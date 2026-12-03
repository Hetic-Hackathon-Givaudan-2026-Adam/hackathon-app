/* RLS applies to every request. In-memory records only live for this page. */
window.AtelierData = (() => {
  let loading;
  let projects = [];
  let messages = [];
  let preferences = {};
  let writes = Promise.resolve();
  const deleting = new Set();
  // An older request may finish after the deletion has been confirmed.
  const removed = new Set();

  function value(result) {
    if (result.error) throw result.error;
    return result.data;
  }

  function project(row) {
    const state = row.state || {};
    const brief = (row.briefs || []).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    const fallbackStatus = { draft: "draft", pending: "expert", in_progress: "proposed", completed: "done", cancelled: "cancelled" };
    return {
      ...state,
      id: row.id, name: row.name, created: row.created_at, date: row.updated_at,
      product: state.product || brief?.fields?.product,
      brief: state.brief || brief?.fields,
      source: state.source || (brief?.file_name ? { type: "import", fileName: brief.file_name } : null),
      blends: state.blends || (row.recommendations || []).map((item) => ({
        ...item.composition_data, id: item.composition_id, name: item.composition_name,
      })),
      status: state.status || fallbackStatus[row.status] || "draft",
      conversationOwner: row.client_id,
      conversationDeletable: row.status === "draft" && ["draft", "proposed"].includes(state.status ?? "draft"),
      revision: row.revision, commercialId: row.commercial_id, clientName: row.client_label,
    };
  }

  async function load() {
    const session = await AtelierSession.ready;
    if (!session) return false;
    const [p, m, pref] = await Promise.all([
      supabaseClient.from("projects").select(
        "*, briefs(fields,file_name,created_at), recommendations(composition_data,composition_id,composition_name)",
      ).order("updated_at", { ascending: false }),
      supabaseClient.from("project_messages").select("*").order("created_at"),
      supabaseClient.from("atelier_preferences").select("data").eq("owner", session.id).maybeSingle(),
    ]);
    const nextProjects = value(p).map(project);
    const nextMessages = value(m);
    const nextPreferences = value(pref)?.data || {};
    projects = nextProjects.filter((p) => !removed.has(p.id));
    messages = nextMessages.filter((m) => !removed.has(m.project_id));
    preferences = nextPreferences;
    AtelierSession.renderMessagesBadge();
    return true;
  }

  function report(error) {
    console.error("Données Atelier", error.message);
    let status = document.querySelector("#atelier-data-status");
    if (!status) {
      status = document.createElement("p");
      status.id = "atelier-data-status";
      status.setAttribute("role", "alert");
      document.body.prepend(status);
    }
    status.textContent = "Impossible de synchroniser les données. Vérifiez la connexion et rechargez cette page.";
  }

  async function saveProject(snapshot) {
    const id = snapshot.id || crypto.randomUUID();
    if (removed.has(id)) throw new Error("Cette conversation a été supprimée.");
    const previous = projects.find((p) => p.id === id);
    const data = { ...snapshot };
    for (const key of ["id", "created", "date", "revision", "commercialId", "clientName",
      "conversationOwner", "conversationDeletable"]) delete data[key];
    const row = await AtelierAPI.saveProject(id, previous?.revision ?? -1, data);
    const saved = project(row);
    if (!removed.has(id)) projects = [saved, ...projects.filter((p) => p.id !== id)];
    return saved;
  }

  // « Créer un projet » history (⋯ menu). Renaming saves the same project with a new name.
  async function renameProject(id, name) {
    const current = projects.find((p) => p.id === id);
    if (!current) throw new Error("Conversation introuvable.");
    return saveProject({ ...current, name });
  }

  function canDeleteConversation(project) {
    const session = AtelierSession.get();
    return session?.role === "client" && !!project && project.conversationOwner === session.id
      && project.conversationDeletable && !project.deletedAt;
  }

  function deletionError(error) {
    const { status } = error;
    if (status === 401 || ["PGRST301", "PGRST303", "session_not_found", "refresh_token_not_found",
      "refresh_token_already_used", "bad_jwt"].includes(error.code) || error.name === "AuthSessionMissingError") {
      return "Votre session a expiré. Reconnectez-vous pour réessayer.";
    }
    if (error.code === "42501" || status === 403) return "Permission refusée. La suppression est réservée au compte client propriétaire.";
    if (error.code === "P0002") return "La conversation est introuvable ou déjà engagée. Actualisez la page pour vérifier son état.";
    if (error.code === "PGRST202" || error.code === "42883") return "La fonction de suppression est indisponible sur le serveur.";
    if (status === 0 || error.name === "TypeError" || error.name === "AuthRetryableFetchError") {
      return "La connexion au serveur a échoué. Vérifiez votre connexion, puis actualisez la page pour vérifier l’état de la conversation.";
    }
    return error.message || "Impossible de supprimer cette conversation.";
  }

  async function deleteConversation(id) {
    if (typeof id !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
      throw new Error("Identifiant de conversation invalide. Actualisez la page.");
    }
    if (deleting.has(id)) throw new Error("La suppression est déjà en cours.");
    deleting.add(id);
    try {
      const { data, error } = await supabaseClient.auth.getSession();
      if (error) throw error;
      const session = AtelierSession.get();
      if (!data?.session || data.session.user.id !== session?.id) {
        throw new Error("Votre session a expiré. Reconnectez-vous pour réessayer.");
      }
      const current = projects.find((p) => p.id === id);
      if (!canDeleteConversation(current)) {
        throw new Error("Cette conversation est introuvable, déjà engagée ou inaccessible à votre compte.");
      }
      const result = await supabaseClient.rpc("atelier_delete_conversation", { project: id });
      if (result.error) throw Object.assign(new Error(result.error.message), result.error, { status: result.status });
      removed.add(id);
      projects = projects.filter((p) => p.id !== id);
      messages = messages.filter((m) => m.project_id !== id);
      AtelierSession.renderMessagesBadge();
    } catch (error) {
      throw new Error(deletionError(error), { cause: error });
    } finally {
      deleting.delete(id);
    }
  }

  async function deleteConversations(ids) {
    const deleted = [], failed = [];
    for (const id of new Set(ids)) {
      try { await deleteConversation(id); deleted.push(id); }
      catch (error) { failed.push({ id, message: error.message }); }
    }
    return { deleted, failed };
  }

  async function send(projectId, content) {
    const { id, role } = AtelierSession.get();
    const row = value(await supabaseClient.from("project_messages").insert({
      project_id: projectId, sender_id: id, sender_role: role, content,
    }).select().single());
    messages.push(row);
    return row;
  }

  async function trashProject(id, deleted) {
    if (AtelierSession.get()?.role !== "client") throw new Error("Compte client requis.");
    const previous = projects.find((p) => p.id === id);
    if (!previous) throw new Error("Projet introuvable. Rechargez la page.");
    return saveProject({ ...previous, deletedAt: deleted ? new Date().toISOString() : null });
  }

  async function markRead(projectId) {
    const { id } = AtelierSession.get();
    const pending = messages.filter((m) => !m.read_at && m.sender_id !== id && (!projectId || m.project_id === projectId));
    if (!pending.length) return;
    value(await supabaseClient.rpc("atelier_read_messages", { messages: pending.map((m) => m.id) }));
    pending.forEach((m) => { m.read_at = new Date().toISOString(); });
  }

  function savePreference(key, data) {
    if (key !== "usualConstraints") preferences = { ...preferences, [key]: data };
    const snapshot = structuredClone(data);
    writes = writes.catch(() => {}).then(async () => {
      value(await supabaseClient.rpc("atelier_save_preference", { pref: key, items: snapshot }));
      if (key === "usualConstraints") preferences = { ...preferences, [key]: snapshot };
    });
    writes.catch(report);
    return writes;
  }

  return {
    get ready() { return loading ||= load().catch((error) => { report(error); return false; }); },
    load, report, saveProject, renameProject, canDeleteConversation, deleteConversation, deleteConversations, send, markRead, value, savePreference,
    preference: (key, fallback = []) => structuredClone(preferences[key] ?? fallback),
    projects: () => projects.filter((p) => !p.deletedAt),
    deletedProjects: () => projects.filter((p) => p.deletedAt),
    deleteProject: (id) => trashProject(id, true),
    restoreProject: (id) => trashProject(id, false),
    messages: () => messages,
  };
})();
