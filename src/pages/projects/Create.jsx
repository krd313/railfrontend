import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import FormLayout from "../../components/FormLayout";
import api from "../../axios";
import toast from "react-hot-toast";

function ProjectsCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    description: "",
    notes: "",
    due_date: new Date().toISOString().split("T")[0],
    status: "pending",
    priority: 1,
    images: [],
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [imagePreviews, setImagePreviews] = useState([]);
  const previewUrlsRef = useRef([]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    const files = Array.isArray(form.images) ? form.images : [];

    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = [];

    const nextPreviews = files.map((file) => {
      if (!file.type.startsWith("image/")) {
        return { name: file.name, url: null, isImage: false };
      }

      const url = URL.createObjectURL(file);
      previewUrlsRef.current.push(url);
      return { name: file.name, url, isImage: true };
    });

    setImagePreviews(nextPreviews);
  }, [form.images]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "images") {
      const selectedFiles = files ? Array.from(files) : [];

      setForm((prev) => {
        const existing = Array.isArray(prev.images) ? prev.images : [];
        const merged = [...existing];

        selectedFiles.forEach((file) => {
          const alreadyExists = merged.some(
            (f) =>
              f.name === file.name &&
              f.size === file.size &&
              f.lastModified === file.lastModified
          );

          if (!alreadyExists) merged.push(file);
        });
        return { ...prev, images: merged };
      });

      // Reset input so selecting the same file again still triggers onChange.
      e.target.value = "";
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (key === "images") {
          if (Array.isArray(val) && val.length > 0) {
            val.forEach((file) => data.append("images[]", file));
          }
          return;
        }

        if (val !== null && val !== "") data.append(key, val);
      });
      const userId = localStorage.getItem("user_id");
      if (userId) data.append("user_id", userId);
      await api.post("/projects", data, {
        headers: { "Content-Type": undefined },
      });
      toast.success("Project created successfully!");
      navigate(-1);
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        const msg = Object.values(errors).flat().join(" ");
        setError(msg);
        toast.error(msg);
      } else {
        const msg = err.response?.data?.message ?? "Failed to create project.";
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <FormLayout title="Create Project">
      <form onSubmit={handleSubmit} className="mt-4 max-w-2xl bg-white rounded shadow p-6 flex flex-col gap-4">
        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div>
          <label className={labelClass}>Name</label>
          <input name="name" value={form.name} onChange={handleChange} className={inputClass} required />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows={3} className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <textarea name="notes" value={form.notes} onChange={handleChange} rows={3} className={inputClass} />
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
              <option value="active">Active</option>
              <option value="on hold">On Hold</option>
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
          <label className={labelClass}>Image</label>
          <input
            type="file"
            name="images"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={handleChange}
            className="text-sm text-gray-600"
          />
          {imagePreviews.length > 0 ? (
            <div className="mt-2 space-y-2">
              {imagePreviews.map((item) => (
                <div key={`${item.name}-${item.url ?? "file"}`} className="flex items-center gap-2">
                  {item.isImage ? (
                    <img src={item.url} alt={item.name} className="w-12 h-12 object-cover rounded border border-gray-300" />
                  ) : (
                    <div className="w-12 h-12 rounded border border-gray-300 bg-gray-50" />
                  )}
                  <p className="text-xs text-gray-500">{item.name}</p>
                </div>
              ))}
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
    </FormLayout>
  );
}

export default ProjectsCreate;