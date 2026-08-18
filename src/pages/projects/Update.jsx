import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import FormLayout from "../../components/FormLayout";
import api from "../../axios";
import toast from "react-hot-toast";

function ProjectsUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    description: "",
    notes: "",
    due_date: "",
    status: "pending",
    priority: 1,
    image: null,
  });
  const [existingImage, setExistingImage] = useState(null);
  const [existingImages, setExistingImages] = useState([]);
  const [error, setError] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const previewUrlRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api.get(`/projects/${id}`),
      api.get("/project-images"),
    ]).then(([projectRes, imagesRes]) => {
      const p = projectRes.data?.data ?? projectRes.data;
      setForm({
        name: p.name ?? "",
        description: p.description ?? "",
        notes: p.notes ?? "",
        due_date: p.due_date ? p.due_date.split("T")[0] : "",
        status: p.status ?? "pending",
        priority: p.priority ?? 1,
        image: null,
      });
      setExistingImage(p.image ?? null);

      const allImages = Array.isArray(imagesRes.data)
        ? imagesRes.data
        : Array.isArray(imagesRes.data?.data)
          ? imagesRes.data.data
          : [];

      const projectImages = allImages.filter(
        (img) => Number(img.project_id) === Number(id)
      );
      setExistingImages(projectImages);
    }).catch((err) => {
      console.error("Failed to load project:", err);
      setError("Failed to load project. " + (err.response?.data?.message ?? ""));
    }).finally(() => setLoadingData(false));
  }, [id]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files && files[0]) {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      const file = files[0];
      const url = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
      previewUrlRef.current = url;
      setImagePreview(url);
      setForm((prev) => ({ ...prev, [name]: file }));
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
      data.append("_method", "PUT");
      Object.entries(form).forEach(([key, val]) => {
        if (val !== null) data.append(key, val ?? "");
      });
      await api.post(`/projects/${id}`, data, {
        headers: { "Content-Type": undefined },
      });
      toast.success("Project updated successfully!");
      navigate(-1);
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        const msg = Object.values(errors).flat().join(" ");
        setError(msg);
        toast.error(msg);
      } else {
        const msg = err.response?.data?.message ?? "Failed to update project.";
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
  const openFileInNewTab = async (img) => {
    if (!img?.id) return;

    const tab = window.open("about:blank", "_blank");

    try {
      const response = await api.get(`/project-images/${img.id}`, {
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
  const isImageFile = (fileType, fileNameOrPath) => {
    const byMime = String(fileType ?? "").toLowerCase().startsWith("image/");
    if (byMime) return true;

    const value = String(fileNameOrPath ?? "").toLowerCase();
    return /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(value);
  };

  return (
    <FormLayout title="Project Edit">
      {loadingData && <p className="mt-4 text-sm text-gray-500">Loading...</p>}
      {!loadingData && error && <p className="mt-4 text-sm text-red-500">{error}</p>}
      {!loadingData && !error && (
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
          <input type="file" name="image" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={handleChange} className="text-sm text-gray-600" />
          {imagePreview && (
            <img src={imagePreview} alt="preview" className="mt-2 w-12 h-12 object-cover rounded border border-gray-300" />
          )}
          {!imagePreview && existingImage && (
            <img src={`/storage/${existingImage}`} alt="current" className="mt-2 w-12 h-12 object-cover rounded border border-gray-300" />
          )}
          {form.image && !imagePreview && (
            <p className="mt-2 text-xs text-gray-500">{form.image.name}</p>
          )}

          {existingImages.length > 0 ? (
            <div className="mt-3 space-y-2">
              {existingImages.map((img) => {
                const isImage = isImageFile(img.file_type, img.file_name ?? img.image_path);
                return (
                  <div key={img.id} className="flex items-center gap-2">
                    {isImage ? (
                      <img
                        src={`/storage/${img.image_path}`}
                        alt={img.file_name ?? "project image"}
                        onDoubleClick={() => openFileInNewTab(img)}
                        title="Double-click to open file"
                        className="w-12 h-12 object-cover rounded border border-gray-300"
                      />
                    ) : (
                      <div
                        onDoubleClick={() => openFileInNewTab(img)}
                        title="Double-click to open file"
                        className="w-12 h-12 cursor-pointer rounded border border-gray-300 bg-gray-50"
                      />
                    )}
                    <p
                      onDoubleClick={() => openFileInNewTab(img)}
                      title="Double-click to open file"
                      className="cursor-pointer text-xs text-gray-500 hover:text-indigo-600"
                    >
                      {img.file_name ?? img.image_path}
                    </p>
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
    </FormLayout>
  );
}

export default ProjectsUpdate;