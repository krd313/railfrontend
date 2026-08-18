import { useState } from "react";
import { useNavigate } from "react-router-dom";
import FormLayout from "../components/FormLayout";
import api from "../axios";
import toast from "react-hot-toast";

const inputClass = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.password_confirmation) {
      setError("New passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/change-password", {
        current_password: form.current_password,
        password: form.password,
        password_confirmation: form.password_confirmation,
      });
      toast.success("Password changed successfully!");
      navigate(-1);
    } catch (err) {
//console.log(error.response.data); //
       setError(err.response?.data?.message ?? "Failed to change password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormLayout title="Change Password">
      <form onSubmit={handleSubmit} className="bg-white rounded shadow p-6 max-w-md mx-auto flex flex-col gap-4 text-sm">
        {error && <p className="text-red-500 text-xs">{error}</p>}

        <div>
          <label className="block mb-1 font-medium text-gray-600">Current Password</label>
          <input
            type="password"
            name="current_password"
            value={form.current_password}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="block mb-1 font-medium text-gray-600">New Password</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="block mb-1 font-medium text-gray-600">Confirm New Password</label>
          <input
            type="password"
            name="password_confirmation"
            value={form.password_confirmation}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-violet-600 text-white px-4 py-2 rounded hover:bg-violet-700 disabled:opacity-50 transition-colors"
        >
          {loading ? "Saving..." : "Change Password"}
        </button>
      </form>
    </FormLayout>
  );
}
