window.AtelierAPI = (() => {
  const config = window.AtelierConfig;
  const api = { status: "unknown" };

  async function request(path, options, timeout, base = config.apiUrl) {
    if (!base && (path.startsWith("/atelier/") || path === "/health")) {
      throw new Error("L’API Atelier n’est pas configurée.");
    }
    let response;
    const deadline = AbortSignal.timeout(timeout);
    const signal = options?.signal ? AbortSignal.any([options.signal, deadline]) : deadline;
    try {
      response = await fetch(base + path, {
        ...options,
        // ngrok (free plan) shows a warning page to browsers unless this header is sent
        headers: { "ngrok-skip-browser-warning": "true", ...(options?.headers || {}) },
        signal,
        redirect: config.publicDeployment ? "error" : "follow",
      });
    } catch (error) {
      if (options?.signal?.aborted || (!(error instanceof TypeError) && error.name !== "TimeoutError")) throw error;
      throw Object.assign(new Error("L’API Atelier ne répond pas.", { cause: error }), { unavailable: true });
    }
    if (!response.ok) {
      const detail = (await response.json().catch(() => null))?.detail;
      throw Object.assign(new Error(
        typeof detail === "string" ? detail : detail?.message || `Erreur du service Atelier (${response.status}).`,
      ), {
        unavailable: [502, 504].includes(response.status)
          || (response.status === 503 && detail?.code === "ollama_unavailable"),
      });
    }
    return response.json();
  }

  api.verifySession = async () => {
    const { data, error } = await supabaseClient.auth.getUser();
    if (error || !data.user || data.user.id !== window.AtelierSession.get()?.id) {
      throw new Error(error?.message || "Reconnectez-vous pour continuer.");
    }
  };

  async function token() {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error || !data.session) throw new Error("Reconnectez-vous pour continuer.");
    return { Authorization: `Bearer ${data.session.access_token}` };
  }

  const conversationBase = config.christelleRagEnabled ? config.chatUrl : (config.apiUrl || config.chatUrl);

  // The external Christelle test engine does not receive Supabase credentials.
  api.chat = async (projectState, userInput, signal) => request("/atelier/chat", {
    method: "POST",
    signal,
    headers: { ...(!config.christelleRagEnabled ? await token() : {}), "Content-Type": "application/json" },
    body: JSON.stringify({
      projectState, userInput,
      context: { rejectedBlends: AtelierStore.rejectedBlends() },
    }),
  }, config.chatTimeoutMs, conversationBase);

  api.sensoryBrief = async (file) => request("/sensory/brief", {
    method: "POST",
    headers: {
      ...(config.publicDeployment ? await token() : {}),
      "Content-Type": "application/octet-stream",
      "X-Filename": encodeURIComponent(file.name),
    },
    body: file,
  }, config.importTimeoutMs, "");

  api.sensoryChat = async (payload, signal) => {
    const origin = window.location?.origin || "https://atelier.invalid";
    const base = config.sensoryChatUrl?.replace(/\/+$/, "");
    if (!base || new URL(base, origin).origin !== origin) {
      throw new Error("La passerelle sensorielle Atelier n’est pas configurée sur ce site.");
    }
    return request("/atelier/chat", {
      method: "POST",
      signal,
      headers: { ...await token(), "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }, 180000, base);
  };

  api.personalRag = async (body, signal) => request("/rag-test/chat", {
    method: "POST", signal, headers: {"Content-Type":"application/json"}, body:JSON.stringify(body),
  }, 155000, "");

  api.question = async (projectState, question) => request("/atelier/question", {
    method: "POST",
    headers: { ...await token(), "Content-Type": "application/json" },
    body: JSON.stringify({ projectState, question }),
  }, 20000);

  // The API's /atelier/projects/save relays to the Supabase RPC
  // public.atelier_save_project with the client's own token. When the API is
  // unavailable (and only then), the same RPC is called directly, with the
  // same arguments and revision check (protected by RLS / SECURITY DEFINER,
  // granted to authenticated clients). Its errors keep the API's wording.
  api.saveProject = async (id, revision, snapshot) => {
    try {
      return await request("/atelier/projects/save", {
        method: "POST",
        headers: { ...await token(), "Content-Type": "application/json" },
        body: JSON.stringify({ project: id, expected_revision: revision, snapshot }),
      }, 15000);
    } catch (error) {
      if (!error.unavailable || typeof supabaseClient === "undefined" || !supabaseClient) throw error;
      const { data, error: rpcError } = await supabaseClient.rpc("atelier_save_project", {
        project: id, expected_revision: revision, snapshot,
      });
      if (rpcError) {
        const message = ["PT409", "40001", "23505"].includes(rpcError.code)
          ? "Le projet a changé. Rechargez la page avant de continuer."
          : rpcError.code === "22023" ? "Les données du projet sont invalides ou trop volumineuses."
            : "Impossible d’enregistrer le projet dans Supabase.";
        throw new Error(message, { cause: rpcError });
      }
      return Array.isArray(data) ? data[0] : data;
    }
  };

  api.deleteAccount = async (password) => request("/atelier/account/delete", {
    method: "POST",
    headers: { ...await token(), "Content-Type": "application/json" },
    body: JSON.stringify({ password, confirm: true }),
  }, 20000);

  api.importBrief = async (file) => {
    if (config.personalRagEnabled) throw new Error("Pour cet essai RAG, collez le texte de votre brief dans la conversation. L’import de fichiers n’est pas encore relié à ce parcours.");
    const body = new FormData();
    body.append("file", file, file.name);
    return request("/atelier/brief/import", { method: "POST", headers: await token(), body }, config.importTimeoutMs);
  };

  const labels = {
    unknown: "Vérification…", connected: "IA locale connectée", unavailable: "IA locale indisponible",
    incomplete: "Catalogue ou index indisponible",
  };

  api.recheck = async () => {
    api.status = "unknown";
    paint();
    try {
      // the pill shows the state of the AI that runs the conversation
      const health = await request(config.personalRagEnabled ? "/rag-test/health" : "/health", {}, config.healthTimeoutMs, config.personalRagEnabled ? "" : conversationBase);
      if (config.personalRagEnabled) {
        api.status = health.status === "ok" ? "connected" : "unavailable";
        paint();
        return api.status === "connected";
      }
      api.status = !health.ollama.chat_model_installed ? "unavailable"
        : health.catalog_available && health.ollama.embed_model_installed && health.search !== "lexical"
          ? "connected" : "incomplete";
    } catch {
      api.status = "unavailable";
    }
    paint();
    return api.status === "connected";
  };

  function paint() {
    document.querySelectorAll("[data-api-pill]").forEach((pill) => {
      pill.dataset.status = api.status;
      let label = pill.querySelector(".api-pill-label");
      if (!label) {
        const dot = document.createElement("span");
        dot.className = "api-pill-dot";
        dot.setAttribute("aria-hidden", "true");
        label = document.createElement("span");
        label.className = "api-pill-label";
        label.setAttribute("aria-live", "polite");
        pill.replaceChildren(dot, label);
      }
      label.textContent = config.personalRagEnabled && api.status === "connected" ? "Serveur RAG disponible" : labels[api.status];
      pill.title = "Cliquer pour vérifier à nouveau.";
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const pills = document.querySelectorAll("[data-api-pill]");
    pills.forEach((pill) => pill.addEventListener("click", api.recheck));
    if (pills.length) api.recheck();
  });
  return api;
})();
