import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import FormLayout from "../../components/FormLayout";
import api from "../../axios";
import toast from "react-hot-toast";
import { LucideEdit } from "lucide-react";
import ButtonAdd from "../../components/ButtonAdd";
import ButtonComplete from "../../components/ButtonComplete";
import ButtonFilter from "../../components/ButtonFilter";

function TasksUpdate() {
  const noteStatusOptions = [
    { value: "pending", label: "Pending" },
    { value: "in_progress", label: "Active" },
    { value: "on_hold", label: "On Hold" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
  ];
  const normalizeNoteStatus = (status) => {
    if (status === "active") return "in_progress";
    if (status === "on hold") return "on_hold";
    return status || "pending";
  };
  const formatNoteStatus = (status) =>
    noteStatusOptions.find((option) => option.value === normalizeNoteStatus(status))?.label ?? status;
  const formatDisplayDate = (value) => {
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split("-");
      return `${day}-${month}-${year}`;
    }
    return value;
  };

  const { id } = useParams();
  const navigate = useNavigate();
  const today = new Date().toISOString().split("T")[0];
  const [projectsList, setProjectsList] = useState([]);
  const [form, setForm] = useState({
    project_id: "",
    reference: "",
    name: "",
    description: "",
    notes: "",
    due_date: "",
    status: "pending",
    priority: 1,
    images: [],
  });
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteItems, setNoteItems] = useState([]);
  const noteColumns = ["Date", "Due Date", "Status", "Note", "Actions"];
  const defaultVisibleNoteColumns = {
    Date: true,
    "Due Date": true,
    Status: true,
    Note: true,
    Actions: true,
  };
  const [visibleNoteColumns, setVisibleNoteColumns] = useState(() => {
    try {
      const raw = localStorage.getItem("tasks_update_note_visible_columns");
      if (!raw) return defaultVisibleNoteColumns;
      const parsed = JSON.parse(raw);
      return { ...defaultVisibleNoteColumns, ...parsed };
    } catch {
      return defaultVisibleNoteColumns;
    }
  });
  const [hideCompletedNotes, setHideCompletedNotes] = useState(false);
  const [noteEntry, setNoteEntry] = useState({
    date: today,
    due_date: today,
    status: "pending",
    note: "",
    note_id: null,
  });
  const initialNoteIdsRef = useRef([]);
  const originalNoteMapRef = useRef({});
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [existingImages, setExistingImages] = useState([]);
  const [error, setError] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [loading, setLoading] = useState(false);
  const [attachmentPreviews, setAttachmentPreviews] = useState([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const previewUrlsRef = useRef([]);
  const fileInputRef = useRef(null);
  const notesLoadedFromTaskRef = useRef(false);

  const normalizeTaskNotes = useCallback((list) => {
    const notes = Array.isArray(list) ? list : [];

    return notes.map((item) => ({
      localId: `existing-${item.id ?? item.note_id ?? item.task_note_id}`,
      note_id: item.id ?? item.note_id ?? item.task_note_id ?? null,
      task_id: item.task_id ?? item.task?.id ?? null,
      date: item.date ? String(item.date).split("T")[0] : today,
      due_date: item.due_date ? String(item.due_date).split("T")[0] : today,
      status: normalizeNoteStatus(item.status),
      note: item.note ?? item.notes ?? "",
    }));
  }, [today]);

  const persistExistingTaskNote = async (noteId, payload) => {
    const userId = localStorage.getItem("user_id");
    const response = await api.put(`/tasknotes/${noteId}`, {
      task_id: Number(id),
      date: payload.date,
      status: normalizeNoteStatus(payload.status),
      note: payload.note,
      ...(userId ? { user_id: userId } : {}),
    });

    const updatedNote = response.data?.data ?? response.data;

    // Some backends return only a message/empty body for successful updates.
    // In that case, keep the local payload and assume success from HTTP status.
    if (!updatedNote || typeof updatedNote !== "object" || !updatedNote.id) {
      return {
        localId: `existing-${noteId}`,
        note_id: noteId,
        task_id: Number(id),
        date: payload.date,
        due_date: payload.due_date ?? today,
        status: normalizeNoteStatus(payload.status),
        note: payload.note,
      };
    }

    return normalizeTaskNotes([updatedNote])[0];
  };

  useEffect(() => {
    // Fetch projects list for dropdown (sorted A-Z)
    api.get("/projects")
      .then((res) => {
        const sorted = res.data.slice().sort((a, b) => a.name.localeCompare(b.name));
        setProjectsList(sorted);
      })
      .catch(() => {});

    // Fetch task data + task images
    Promise.all([
      api.get(`/tasks/${id}`),
      api.get("/task-images"),
    ])
      .then(([taskRes, imagesRes]) => {
        const t = taskRes.data?.data ?? taskRes.data;
        const taskNotes =
          t.tasknotes ??
          t.task_notes ??
          t.taskNotes ??
          t.notes_list ??
          t.note_items ??
          [];

        const normalizedTaskNotes = normalizeTaskNotes(taskNotes);

        setForm({
          project_id: t.project_id ?? "",
          reference: t.reference ?? "",
          name: t.name ?? "",
          description: t.description ?? "",
          notes: t.notes ?? "",
          due_date: t.due_date ? t.due_date.split("T")[0] : "",
          status: t.status ?? "pending",
          priority: t.priority ?? 1,
          images: [],
        });
        setExistingImage(t.image ?? null);

        const allImages = Array.isArray(imagesRes.data)
          ? imagesRes.data
          : Array.isArray(imagesRes.data?.data)
            ? imagesRes.data.data
            : [];

        const taskImages = allImages.filter((img) => Number(img.task_id) === Number(id));
        setExistingImages(taskImages);

        if (normalizedTaskNotes.length > 0) {
          notesLoadedFromTaskRef.current = true;
          setNoteItems(normalizedTaskNotes);
          initialNoteIdsRef.current = normalizedTaskNotes
            .map((item) => item.note_id)
            .filter(Boolean);
          originalNoteMapRef.current = Object.fromEntries(
            normalizedTaskNotes
              .filter((item) => item.note_id)
              .map((item) => [item.note_id, item])
          );
        }
      })
      .catch((err) => {
        setError("Failed to load task. " + (err.response?.data?.message ?? ""));
      })
      .finally(() => setLoadingData(false));

    api.get("/tasknotes", { params: { task_id: id } })
      .then((res) => {
        if (notesLoadedFromTaskRef.current) return;

        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : [];

        const normalized = normalizeTaskNotes(list).filter(
          (item) => Number(item.task_id) === Number(id)
        );

        setNoteItems(normalized);
        initialNoteIdsRef.current = normalized
          .map((item) => item.note_id)
          .filter(Boolean);
        originalNoteMapRef.current = Object.fromEntries(
          normalized
            .filter((item) => item.note_id)
            .map((item) => [item.note_id, item])
        );
      })
      .catch(() => {});

    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, [id, today, normalizeTaskNotes]);

  const rebuildAttachmentPreviews = (files) => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = [];

    const next = files.map((file) => {
      const isImage = file.type.startsWith("image/");
      const isPdf = file.type === "application/pdf";
      const url = isImage || isPdf ? URL.createObjectURL(file) : null;
      if (url) previewUrlsRef.current.push(url);
      return {
        name: file.name,
        type: file.type,
        isImage,
        isPdf,
        url,
      };
    });

    setAttachmentPreviews(next);
  };

  const appendAttachmentFiles = (incomingFiles) => {
    const selectedFiles = Array.isArray(incomingFiles) ? incomingFiles : [];
    if (selectedFiles.length === 0) return;

    setForm((prev) => {
      const existing = Array.isArray(prev.images) ? prev.images : [];
      const merged = [...existing];

      selectedFiles.forEach((file) => {
        const exists = merged.some(
          (f) =>
            f.name === file.name &&
            f.size === file.size &&
            f.lastModified === file.lastModified
        );

        if (!exists) merged.push(file);
      });

      rebuildAttachmentPreviews(merged);
      return { ...prev, images: merged };
    });
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "images") {
      appendAttachmentFiles(files ? Array.from(files) : []);
      e.target.value = "";
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleDropAttachments = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    appendAttachmentFiles(dropped);
  };

  const removeAttachmentAt = (index) => {
    setForm((prev) => {
      const current = Array.isArray(prev.images) ? prev.images : [];
      const next = current.filter((_, i) => i !== index);
      rebuildAttachmentPreviews(next);
      return { ...prev, images: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = new FormData();
      data.append("_method", "PUT");
      Object.entries(form).forEach(([key, val]) => {
        if (key === "notes") return;
        if (key === "images") return;
        if (val !== null) data.append(key, val ?? "");
      });
      const userId = localStorage.getItem("user_id");
      if (userId) data.append("user_id", userId);
      await api.post(`/tasks/${id}`, data, {
        headers: { "Content-Type": undefined },
      });

      if (Array.isArray(form.images) && form.images.length > 0) {
        const imageData = new FormData();
        imageData.append("task_id", id);
        form.images.forEach((file) => imageData.append("images[]", file));
        if (userId) imageData.append("user_id", userId);

        await api.post("/task-images", imageData, {
          headers: { "Content-Type": undefined },
        });
      }

      toast.success("Task updated successfully!");
      navigate(-1);
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        const msg = Object.values(errors).flat().join(" ");
        setError(msg);
        toast.error(msg);
      } else {
        const msg = err.response?.data?.message ?? "Failed to update task.";
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const openNoteModal = () => {
    setNoteEntry({
      date: today,
      due_date: form.due_date || today,
      status: "pending",
      note: "",
      note_id: null,
    });
    setIsNoteModalOpen(true);
  };

  const resetNoteEntry = () => {
    setNoteEntry({
      date: today,
      due_date: form.due_date || today,
      status: "pending",
      note: "",
      note_id: null,
    });
  };

  const closeNoteModal = () => {
    resetNoteEntry();
    setIsNoteModalOpen(false);
  };

  const handleNoteEntryChange = (e) => {
    const { name, value } = e.target;
    setNoteEntry((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveNoteEntry = async () => {
    const noteText = noteEntry.note.trim();
    const inferredExistingNoteId =
      noteEntry.note_id ??
      (editingNoteId?.startsWith("existing-")
        ? Number(editingNoteId.replace("existing-", ""))
        : null);

    if (!noteText) {
      toast.error("Please enter a note.");
      return;
    }

    const nextItem = {
      localId: editingNoteId ?? `new-${Date.now()}`,
      note_id: noteEntry.note_id ?? null,
      task_id: Number(id),
      date: noteEntry.date,
      due_date: noteEntry.due_date,
      status: noteEntry.status,
      note: noteText,
    };

    if (editingNoteId) {
      if (!inferredExistingNoteId || Number.isNaN(Number(inferredExistingNoteId))) {
        toast.error("Unable to find note id for update. Please refresh and try again.");
        return;
      }

      try {
        const updatedNote = await persistExistingTaskNote(inferredExistingNoteId, {
          date: noteEntry.date,
          status: noteEntry.status,
          note: noteText,
        });

        setNoteItems((prev) =>
          prev.map((item) =>
            item.localId === editingNoteId
              ? { ...nextItem, ...updatedNote, localId: item.localId, due_date: item.due_date }
              : item
          )
        );

        originalNoteMapRef.current[inferredExistingNoteId] = {
          ...nextItem,
          ...updatedNote,
        };
        toast.success("Note updated successfully!");
      } catch (err) {
        const validationMsg = err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(" ")
          : null;
        const msg = validationMsg ?? err.response?.data?.message ?? err.message ?? "Failed to update note.";
        toast.error(msg);
        return;
      }
    } else {
      if (editingNoteId) {
        toast.error("Edit mode requires an existing note id. Please refresh and try again.");
        return;
      }

      try {
        const userId = localStorage.getItem("user_id");
        const data = new FormData();
        data.append("task_id", Number(id));
        data.append("date", noteEntry.date);
        data.append("note", noteText);
        data.append("status", normalizeNoteStatus(noteEntry.status));
        if (userId) data.append("user_id", userId);

        const response = await api.post("/tasknotes", data, {
          headers: { "Content-Type": undefined },
        });

        const createdNote = response.data?.data ?? response.data;
        const createdNoteId = createdNote?.id ?? null;

        setNoteItems((prev) => {
          return [
            ...prev,
            {
              ...nextItem,
              note_id: createdNoteId,
              localId: `existing-${createdNoteId ?? Date.now()}`,
            },
          ];
        });

        if (createdNoteId) {
          initialNoteIdsRef.current = [...initialNoteIdsRef.current, createdNoteId];
          originalNoteMapRef.current[createdNoteId] = {
            ...nextItem,
            note_id: createdNoteId,
            localId: `existing-${createdNoteId}`,
          };
        }

        toast.success("Note saved successfully!");
      } catch (err) {
        const validationMsg = err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(" ")
          : null;
        const msg = validationMsg ?? err.response?.data?.message ?? err.message ?? "Failed to save note.";
        toast.error(msg);
        return;
      }
    }

    setIsNoteModalOpen(false);
    resetNoteEntry();
    setEditingNoteId(null);
  };

  const handleEditNoteItem = (item) => {
    setEditingNoteId(item.localId);
    const resolvedNoteId =
      item.note_id ??
      (item.localId?.startsWith("existing-")
        ? Number(item.localId.replace("existing-", ""))
        : null);

    setNoteEntry({
      date: item.date,
      due_date: item.due_date,
      status: normalizeNoteStatus(item.status),
      note: item.note,
      note_id: resolvedNoteId,
    });
    setIsNoteModalOpen(true);
  };

  const handleDeleteNoteItem = async (localId) => {
    const noteToDelete = noteItems.find((item) => item.localId === localId);

    if (!noteToDelete) return;

    const resolvedNoteId =
      noteToDelete.note_id ??
      (noteToDelete.localId?.startsWith("existing-")
        ? Number(noteToDelete.localId.replace("existing-", ""))
        : null);

    if (!resolvedNoteId || Number.isNaN(Number(resolvedNoteId))) {
      toast.error("Note id missing. Please refresh and try again.");
      return;
    }

    try {
      const deleteData = new FormData();
      deleteData.append("_method", "DELETE");

      await api.post(`/tasknotes/${resolvedNoteId}`, deleteData, {
        headers: { "Content-Type": undefined },
      });

      const refreshResponse = await api.get("/tasknotes", { params: { task_id: id } });
      const refreshList = Array.isArray(refreshResponse.data)
        ? refreshResponse.data
        : Array.isArray(refreshResponse.data?.data)
          ? refreshResponse.data.data
          : [];
      const normalized = normalizeTaskNotes(refreshList).filter(
        (item) => Number(item.task_id) === Number(id)
      );

      const stillExists = normalized.some((item) => Number(item.note_id) === Number(resolvedNoteId));
      if (stillExists) {
        toast.error("Note was not deleted from database.");
        return;
      }

      setNoteItems(normalized);
    } catch (err) {
      const validationMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(" ")
        : null;
      const msg = validationMsg ?? err.response?.data?.message ?? err.message ?? "Failed to delete note.";
      toast.error(msg);
      return;
    }

    initialNoteIdsRef.current = initialNoteIdsRef.current.filter(
      (noteId) => Number(noteId) !== Number(resolvedNoteId)
    );
    delete originalNoteMapRef.current[resolvedNoteId];

    if (editingNoteId === localId) {
      setEditingNoteId(null);
      resetNoteEntry();
      setIsNoteModalOpen(false);
    }

    toast.success("Note deleted successfully!");
  };

  const toggleNoteColumn = (column) => {
    setVisibleNoteColumns((prev) => ({
      ...prev,
      [column]: prev[column] === false,
    }));
  };

  useEffect(() => {
    localStorage.setItem(
      "tasks_update_note_visible_columns",
      JSON.stringify(visibleNoteColumns)
    );
  }, [visibleNoteColumns]);

  const inputClass =
    "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";
  const openTaskFileInNewTab = async (img) => {
    if (!img?.id) return;

    const tab = window.open("about:blank", "_blank");

    try {
      const response = await api.get(`/task-images/${img.id}`, {
        params: { view: 1 },
        responseType: "blob",
      });

      const contentType = img.file_type || response.headers["content-type"] || "application/octet-stream";
      const blob = new Blob([response.data], { type: contentType });
      const blobUrl = URL.createObjectURL(blob);

      if (tab) {
        tab.location.href = blobUrl;
      } else {
        window.open(blobUrl, "_blank");
      }

      setTimeout(() => URL.revokeObjectURL(blobUrl), 120000);
    } catch (err) {
      if (tab) tab.close();
      const msg = err.response?.data?.message ?? "Failed to open file.";
      toast.error(msg);
    }
  };
  const handleDeleteTaskImage = async (imgId) => {
    try {
      await api.delete(`/task-images/${imgId}`);
      setExistingImages((prev) => prev.filter((img) => img.id !== imgId));
      toast.success("Image deleted successfully!");
    } catch (err) {
      const msg = err.response?.data?.message ?? "Failed to delete image.";
      toast.error(msg);
    }
  };
  const isImageFile = (fileType, fileNameOrPath) => {
    const byMime = String(fileType ?? "").toLowerCase().startsWith("image/");
    if (byMime) return true;

    const value = String(fileNameOrPath ?? "").toLowerCase();
    return /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(value);
  };
  const displayedNoteItems = hideCompletedNotes
    ? noteItems.filter((item) => normalizeNoteStatus(item.status) !== "completed")
    : noteItems;

  return (
    <FormLayout title="Edit Task">
      {loadingData && <p className="mt-4 text-sm text-gray-500">Loading...</p>}
      {!loadingData && error && <p className="mt-4 text-sm text-red-500">{error}</p>}
      {!loadingData && !error && (
        <form onSubmit={handleSubmit} className="mt-4 max-w-2xl bg-white rounded shadow p-6 flex flex-col gap-4">
          {error && <p className="text-red-500 text-sm">{error}</p>}

          <div className="flex gap-4">
            <div className="flex-1">
              <label className={labelClass}>Project</label>
              <select name="project_id" value={form.project_id} onChange={handleChange} className={inputClass} required>
                <option value="">-- Select Project --</option>
                {projectsList.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label className={labelClass}>Reference</label>
              <input name="reference" value={form.reference} onChange={handleChange} className={inputClass} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Name</label>
            <input name="name" value={form.name} onChange={handleChange} className={inputClass} required />
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows={3} className={inputClass} />
          </div>

          {/* Notes section */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <label className="text-sm font-medium text-gray-700">Notes</label>
              <div className="flex items-center gap-2">
                <ButtonAdd onClick={openNoteModal} />
                <ButtonComplete
                  onClick={() => setHideCompletedNotes((prev) => !prev)}
                  showLabel={false}
                  doubleCheck
                  iconClassName="w-5 h-5"
                  buttonClassName={`min-w-[68px] justify-center ${hideCompletedNotes ? "ring-2 ring-green-500" : ""}`}
                />
                <ButtonFilter
                  columns={noteColumns}
                  visibleColumns={visibleNoteColumns}
                  onToggle={toggleNoteColumn}
                  showLabel={false}
                  iconClassName="w-5 h-5"
                  buttonClassName="min-w-[68px] justify-center"
                />
              </div>
            </div>
            <div className="w-full min-h-20 rounded border border-gray-300 px-3 py-2 text-sm">
              {displayedNoteItems.length === 0 ? (
                <p className="text-gray-400">No notes added yet.</p>
              ) : (
                <ul className="space-y-2">
                  {displayedNoteItems.map((item) => (
                    <li
                      key={item.localId}
                      onDoubleClick={(e) => {
                        if (e.target.closest("button")) return;
                        handleEditNoteItem(item);
                      }}
                      className="rounded border border-gray-200 p-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-gray-500">
                          {visibleNoteColumns.Date && `Date: ${formatDisplayDate(item.date)}`}
                          {visibleNoteColumns.Date && visibleNoteColumns["Due Date"] && " | "}
                          {visibleNoteColumns["Due Date"] && `Due Date: ${formatDisplayDate(item.due_date)}`}
                          {(visibleNoteColumns.Date || visibleNoteColumns["Due Date"]) && visibleNoteColumns.Status && " | "}
                          {visibleNoteColumns.Status && `Status: ${formatNoteStatus(item.status)}`}
                        </p>
                        {visibleNoteColumns.Actions ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleEditNoteItem(item)}
                              className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                            >
                              <LucideEdit className="w-4 h-4 inline" />
                              {/* Edit */}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNoteItem(item.localId)}
                              className="rounded border border-red-300 bg-red-200 px-2 py-1 text-xs text-black hover:bg-red-300"
                            >
                              X Delete
                            </button>
                          </div>
                        ) : null}
                      </div>
                      {visibleNoteColumns.Note ? (
                        <p
                          title="Double-click to edit note"
                          className="w-full cursor-pointer whitespace-pre-wrap wrap-break-word text-gray-800"
                        >
                          {item.note}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className={labelClass}>Due Date</label>
              <input type="date" name="due_date" value={form.due_date} onChange={handleChange} className={inputClass} />
            </div>

            <div className="flex-1">
              <label className={labelClass}>Status</label>
              <select name="status" value={form.status} onChange={handleChange} className={inputClass}>
                <option value="">-- Select --</option>
                <option value="pending">Pending</option>
                <option value="in_progress">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="w-32">
              <label className={labelClass}>Priority</label>
              <input type="number" name="priority" value={form.priority} onChange={handleChange} min={1} className={inputClass} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Attachment</label>
            <input
              ref={fileInputRef}
              type="file"
              name="images"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={handleChange}
              className="hidden"
            />
            <div
              onDrop={handleDropAttachments}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragOver(false);
              }}
              className={`mt-1 rounded border-2 border-dashed p-4 transition ${isDragOver ? "border-indigo-500 bg-indigo-50" : "border-gray-300 bg-gray-50"}`}
            >
              <p className="text-sm text-gray-600">Drag and drop files here, or</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 text-xs text-indigo-600 border border-gray-300 rounded px-3 py-1 hover:bg-gray-100"
              >
                Choose files
              </button>

              {attachmentPreviews.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {attachmentPreviews.map((item, index) => (
                    <div key={`${item.name}-${index}`} className="flex items-center gap-2">
                      {item.isImage ? (
                        <img src={item.url} alt={item.name} className="w-12 h-12 object-cover rounded border border-gray-300" />
                      ) : item.isPdf ? (
                        <embed src={item.url} type="application/pdf" className="w-12 h-12 rounded border border-gray-300" />
                      ) : (
                        <div className="w-12 h-12 rounded border border-gray-300 bg-white" />
                      )}
                      <p className="flex-1 text-xs text-gray-600">{item.name}</p>
                      <button
                        type="button"
                        onClick={() => removeAttachmentAt(index)}
                        className="rounded border border-red-300 bg-red-100 px-2 py-1 text-xs text-red-700 hover:bg-red-200"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-gray-400">No files selected.</p>
              )}
            </div>

            {!attachmentPreviews.length && existingImage ? (
              <div className="mt-3">
                {existingImage.toLowerCase().endsWith(".pdf") ? (
                  <embed src={`/storage/${existingImage}`} type="application/pdf" className="w-full h-52 rounded border border-gray-300" />
                ) : (
                  <img src={`/storage/${existingImage}`} alt="current" className="w-40 h-40 object-cover rounded border border-gray-300" />
                )}
              </div>
            ) : null}

            {existingImages.length > 0 ? (
              <div className="mt-3 space-y-2">
                {existingImages.map((img) => {
                  const isImage = isImageFile(img.file_type, img.file_name ?? img.image_path);
                  return (
                    <div key={img.id} className="flex items-center gap-2">
                      {isImage ? (
                        <img
                          src={`/storage/${img.image_path}`}
                          alt={img.file_name ?? "task image"}
                          onDoubleClick={() => openTaskFileInNewTab(img)}
                          title="Double-click to open file"
                          className="w-12 h-12 cursor-pointer object-cover rounded border border-gray-300"
                        />
                      ) : (
                        <div
                          onDoubleClick={() => openTaskFileInNewTab(img)}
                          title="Double-click to open file"
                          className="w-12 h-12 cursor-pointer rounded border border-gray-300 bg-gray-50"
                        />
                      )}
                      <p
                        onDoubleClick={() => openTaskFileInNewTab(img)}
                        title="Double-click to open file"
                        className="cursor-pointer text-xs text-gray-500 hover:text-indigo-600"
                      >
                        {img.file_name ?? img.image_path}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleDeleteTaskImage(img.id)}
                        className="rounded border border-red-300 bg-red-200 px-2 py-1 text-xs text-black hover:bg-red-300"
                      >
                        X Delete
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm rounded bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 transition disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      )}

      {isNoteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded bg-white p-4 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-800">{editingNoteId ? "Edit Note" : "Add Note"}</h2>

            <div className="mt-4 space-y-3">
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className={labelClass}>Date</label>
                  <input
                    type="date"
                    name="date"
                    value={noteEntry.date}
                    onChange={handleNoteEntryChange}
                    className={inputClass}
                  />
                </div>

                <div className="flex-1">
                  <label className={labelClass}>Due Date</label>
                  <input
                    type="date"
                    name="due_date"
                    value={noteEntry.due_date}
                    onChange={handleNoteEntryChange}
                    className={inputClass}
                  />
                </div>

                <div className="flex-1">
                  <label className={labelClass}>Status</label>
                  <select
                    name="status"
                    value={noteEntry.status}
                    onChange={handleNoteEntryChange}
                    className={inputClass}
                  >
                    {noteStatusOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Note</label>
                <textarea
                  name="note"
                  value={noteEntry.note}
                  onChange={handleNoteEntryChange}
                  rows={3}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeNoteModal}
                className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNoteEntry}
                className="rounded bg-indigo-600 px-3 py-1.5 text-sm text-white hover:bg-indigo-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </FormLayout>
  );
}

export default TasksUpdate;

