import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import FormLayout from "../../components/FormLayout";
import api from "../../axios";
import toast from "react-hot-toast";
import { LucideEdit } from "lucide-react";
import ButtonAdd from "../../components/ButtonAdd";
import ButtonComplete from "../../components/ButtonComplete";
import ButtonFilter from "../../components/ButtonFilter";

function TasksCreate() {
  const noteStatusOptions = [
    { value: "pending", label: "Pending" },
    { value: "in_progress", label: "Active" },
    { value: "on_hold", label: "On Hold" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
  ];
  const formatNoteStatus = (status) =>
    noteStatusOptions.find((option) => option.value === status)?.label ?? status;
  const formatDisplayDate = (value) => {
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split("-");
      return `${day}-${month}-${year}`;
    }
    return value;
  };

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const today = new Date().toISOString().split("T")[0];
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    project_id: searchParams.get("project_id") ?? "",
    reference: "",
    name: "",
    description: "",
    notes: "",
    due_date: today,
    status: "pending",
    priority: 1,
    images: [],
  });
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteItems, setNoteItems] = useState([]);
  const [editingNoteId, setEditingNoteId] = useState(null);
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
      const raw = localStorage.getItem("tasks_create_note_visible_columns");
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
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [attachmentPreviews, setAttachmentPreviews] = useState([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const previewUrlsRef = useRef([]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    api.get("/projects").then((res) => {
      const sorted = res.data.slice().sort((a, b) => a.name.localeCompare(b.name));
      setProjects(sorted);
    }).catch(() => {});
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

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
      Object.entries(form).forEach(([key, val]) => {
        if (key === "notes") return;
        if (key === "images") return;
        if (val !== null && val !== "") data.append(key, val);
      });
      const userId = localStorage.getItem("user_id");
      if (userId) data.append("user_id", userId);
      const response = await api.post("/tasks", data, {
        headers: { "Content-Type": undefined },
      });

      const createdTask = response.data?.data ?? response.data;
      const taskId = createdTask?.id;

      if (!taskId) {
        throw new Error("Task created but task id was not returned.");
      }

      if (noteItems.length > 0) {
        await Promise.all(
          noteItems.map((item) =>
            (() => {
              const noteData = new FormData();
              noteData.append("task_id", taskId);
              noteData.append("date", item.date);
              noteData.append("note", item.note);
              noteData.append("status", item.status || "pending");
              if (userId) noteData.append("user_id", userId);

              return api.post("/tasknotes", noteData, {
                headers: { "Content-Type": undefined },
              });
            })()
          )
        );
      }

      if (Array.isArray(form.images) && form.images.length > 0) {
        const imageData = new FormData();
        imageData.append("task_id", taskId);
        form.images.forEach((file) => imageData.append("images[]", file));
        if (userId) imageData.append("user_id", userId);

        await api.post("/task-images", imageData, {
          headers: { "Content-Type": undefined },
        });
      }

      toast.success("Task created successfully!");
      navigate(-1);
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        const msg = Object.values(errors).flat().join(" ");
        setError(msg);
        toast.error(msg);
      } else {
        const msg = err.response?.data?.message ?? "Failed to create task.";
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
    });
    setIsNoteModalOpen(true);
  };

  const resetNoteEntry = () => {
    setNoteEntry({
      date: today,
      due_date: form.due_date || today,
      status: "pending",
      note: "",
    });
  };

  const closeNoteModal = () => {
    resetNoteEntry();
    setIsNoteModalOpen(false);
    setEditingNoteId(null);
  };

  const handleNoteEntryChange = (e) => {
    const { name, value } = e.target;
    setNoteEntry((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveNoteEntry = () => {
    const noteText = noteEntry.note.trim();

    if (!noteText) {
      toast.error("Please enter a note.");
      return;
    }

    const newItem = {
      id: editingNoteId ?? Date.now(),
      date: noteEntry.date,
      due_date: noteEntry.due_date,
      status: noteEntry.status,
      note: noteText,
    };

    setNoteItems((prev) => {
      if (editingNoteId) {
        return prev.map((item) => (item.id === editingNoteId ? newItem : item));
      }
      return [...prev, newItem];
    });

    setIsNoteModalOpen(false);
    resetNoteEntry();
    setEditingNoteId(null);
  };

  const handleEditNoteItem = (item) => {
    setEditingNoteId(item.id);
    setNoteEntry({
      date: item.date,
      due_date: item.due_date,
      status: item.status,
      note: item.note,
    });
    setIsNoteModalOpen(true);
  };

  const handleDeleteNoteItem = (id) => {
    setNoteItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDeleteEditingNote = () => {
    if (!editingNoteId) return;
    setNoteItems((prev) => prev.filter((item) => item.id !== editingNoteId));
    closeNoteModal();
    toast.success("Note deleted.");
  };

  const toggleNoteColumn = (column) => {
    setVisibleNoteColumns((prev) => ({
      ...prev,
      [column]: prev[column] === false,
    }));
  };

  useEffect(() => {
    localStorage.setItem(
      "tasks_create_note_visible_columns",
      JSON.stringify(visibleNoteColumns)
    );
  }, [visibleNoteColumns]);

  const inputClass =
    "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";
  const displayedNoteItems = hideCompletedNotes
    ? noteItems.filter((item) => item.status !== "completed")
    : noteItems;

  return (
    <FormLayout title="Task Create">
      <form onSubmit={handleSubmit} className="mt-4 max-w-2xl bg-white rounded shadow p-6 flex flex-col gap-4">
        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div className="flex gap-4">
          <div className="flex-1">
            <label className={labelClass}>Project</label>
            <select name="project_id" value={form.project_id} onChange={handleChange} className={inputClass} required>
              <option value="">-- Select Project --</option>
              {projects.map((p) => (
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
                  <li key={item.id} className="rounded border border-gray-200 p-2">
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
                            onClick={() => handleDeleteNoteItem(item.id)}
                            className="rounded border border-red-300 bg-red-200 px-2 py-1 text-xs text-black hover:bg-red-300"
                          >
                            X Delete
                          </button>
                        </div>
                      ) : null}
                    </div>
                      {visibleNoteColumns.Note ? (
                        <p className="w-full whitespace-pre-wrap wrap-break-word text-gray-800">{item.note}</p>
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

      {isNoteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded bg-white p-4 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-800">Add Note</h2>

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
              {editingNoteId ? (
                <button
                  type="button"
                  onClick={handleDeleteEditingNote}
                  className="rounded border border-red-300 bg-red-100 px-3 py-1.5 text-sm text-red-700 hover:bg-red-200"
                >
                  Delete
                </button>
              ) : null}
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

export default TasksCreate;