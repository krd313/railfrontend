import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../axios";
import ButtonBack from "../../components/ButtonBack";
import ButtonAdd from "../../components/ButtonAdd";
import ListSearch from "../../components/ListSearch";
import ButtonFilter from "../../components/ButtonFilter";
import ColumnSort from "../../components/ColomnSort";
import {
  LucideCheckCheck,
  LucideEdit,
  LucideEye,
  LucideTrash,
} from "lucide-react";
import Swal from "sweetalert2";
import s from "../../styles/stylesheet.module.css";

const taskColumns = [
  "#",
  "Reference",
  "Name",
  "Description",
  "Notes",
  "Due Date",
  "Status",
  "Priority",
  "Image",
  "Action",
];

export default function ProjectsTasks() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Project state
  const [project, setProject] = useState(null);
  const [loadingProject, setLoadingProject] = useState(true);
  const [projectError, setProjectError] = useState(null);

  // Tasks state
  const [tasks, setTasks] = useState([]);
  const [hideCompleted, setHideCompleted] = useState(true);
  const [search, setSearch] = useState("");
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState("asc");
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem(`project_tasks_visibleColumns_${id}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return Object.fromEntries(taskColumns.map((col) => [col, true]));
  });

  useEffect(() => {
    // Fetch project info
    api
      .get(`/projects/${id}`)
      .then((res) => setProject(res.data?.data ?? res.data))
      .catch((err) =>
        setProjectError(
          err.response?.data?.message ?? "Failed to load project.",
        ),
      )
      .finally(() => setLoadingProject(false));

    // Fetch tasks for this project (filter by project_id client-side)
    api
      .get("/tasks")
      .then((res) => {
        const all = res.data?.data ?? res.data;
        setTasks(all.filter((t) => String(t.project_id) === String(id)));
      })
      .catch(() => setTasks([]));
  }, [id]);

  const handleSort = (col) => {
    if (sortColumn === col) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(col);
      setSortDirection("asc");
    }
  };

  const sortedTasks = useMemo(() => {
    const filtered = tasks
      .filter((t) => !hideCompleted || t.status?.toLowerCase() !== "completed")
      .filter(
        (t) =>
          !search ||
          [t.name, t.description, t.notes, t.status, t.reference].some((v) =>
            v?.toLowerCase().includes(search.toLowerCase()),
          ),
      );
    if (!sortColumn) return filtered;
    const keyMap = {
      Name: "name",
      "Due Date": "due_date",
      Status: "status",
      Priority: "priority",
      Reference: "reference",
    };
    const key = keyMap[sortColumn];
    if (!key) return filtered;
    return [...filtered].sort((a, b) => {
      const valA = a[key] ?? "";
      const valB = b[key] ?? "";
      return sortDirection === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [tasks, search, sortColumn, sortDirection, hideCompleted]);

  const toggleColumn = (col) => {
    setVisibleColumns((prev) => {
      const updated = { ...prev, [col]: !prev[col] };
      localStorage.setItem(
        `project_tasks_visibleColumns_${id}`,
        JSON.stringify(updated),
      );
      return updated;
    });
  };

  const handleDelete = async (task) => {
    const result = await Swal.fire({
      title: "Delete Task?",
      text: `"${task.name}" will be permanently deleted.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it!",
    });
    if (!result.isConfirmed) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      Swal.fire({
        title: "Deleted!",
        text: "Task has been deleted.",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire(
        "Error",
        error.response?.data?.message ?? "Failed to delete task.",
        "error",
      );
    }
  };

  const visibleCols = taskColumns.filter((col) => visibleColumns[col]);

  return (
    <div className="flex h-screen bg-gray-100">
      <main className="flex-1 overflow-y-auto p-4">
        {/* ── Project header (FormLayout style) ── */}
        <div className="flex items-center justify-between mb-4">
          <h1 className={s.h2}>Project Details</h1>
          <ButtonBack />
        </div>

        {loadingProject && (
          <p className="text-sm text-gray-500">Loading project...</p>
        )}
        {projectError && <p className="text-sm text-red-500">{projectError}</p>}
        {project && (
          <div className="bg-white rounded shadow p-5 mb-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm text-gray-700">
            <div className="md:col-span-2 flex gap-8 items-start">
              <div>
                {/* <span className="font-medium text-gray-500">Name</span> */}
                <h1 className={s.h2}>{project.name}</h1>
              </div>
              {project.description && (
                <div className="flex-1">
                  {/* <span className="font-medium text-gray-500">Description</span> */}
                  <p className="mt-0.5 whitespace-pre-wrap">
                    {project.description}
                  </p>
                </div>
              )}
            </div>
            {/* <div className="md:col-span-2 flex gap-8 items-start">
              <div>
                <span className="font-medium text-gray-500">Due Date</span>
                <p className="mt-0.5">
                  {project.due_date ? new Date(project.due_date).toLocaleDateString("en-GB").replace(/\//g, "-") : "—"}
                </p>
              </div>
              <div>
                <span className="font-medium text-gray-500">Status</span>
                <p className="mt-0.5 capitalize">{project.status}</p>
              </div>
              <div>
                <span className="font-medium text-gray-500">Priority</span>
                <p className="mt-0.5">{project.priority}</p>
              </div>
              {project.notes && (
                <div className="flex-1">
                  <span className="font-medium text-gray-500">Notes</span>
                  <p className="mt-0.5 whitespace-pre-wrap">{project.notes}</p>
                </div>
              )}
            </div> */}
          </div>
        )}

        {/* ── Tasks section (ListLayout style) ── */}
        <div className="flex items-center justify-between mb-2">
          <h2 className={s.h3}>Tasks</h2>
          <div className="flex gap-2 items-center">
            <ButtonAdd to={`/tasks/create?project_id=${id}`} />
            <ListSearch value={search} onChange={setSearch} />
            <button
              onClick={() => setHideCompleted((v) => !v)}
              title={hideCompleted ? "Show completed" : "Hide completed"}
              className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-medium border transition-colors ${hideCompleted ? "bg-green-500 text-white border-green-500 hover:bg-green-600" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-100"}`}
            >
              <LucideCheckCheck className="w-4 h-4" />
            </button>
            <ButtonFilter
              columns={taskColumns}
              visibleColumns={visibleColumns}
              onToggle={toggleColumn}
            />
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-520px)] rounded-lg shadow">
          <table className="min-w-full bg-white text-sm text-gray-700">
            <thead className="text-gray-600 text-xs sticky top-0 z-10">
              <tr>
                {visibleCols.map((col) => (
                  <th
                    key={col}
                    className="px-4 py-3 text-left whitespace-nowrap bg-gray-100 hover:bg-gray-300 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center">
                      {col}
                      {[
                        "Name",
                        "Due Date",
                        "Status",
                        "Priority",
                        "Reference",
                      ].includes(col) && (
                        <ColumnSort
                          column={col}
                          sortColumn={sortColumn}
                          sortDirection={sortDirection}
                          onSort={handleSort}
                        />
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedTasks.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleCols.length}
                    className="text-center py-6 text-gray-400"
                  >
                    No tasks found for this project.
                  </td>
                </tr>
              ) : (
                sortedTasks.map((task, index) => (
                  <tr
                    key={task.id}
                    onDoubleClick={() => navigate(`/tasks/${task.id}/edit`)}
                    className="border-t hover:bg-[#EDEDED] transition-colors cursor-pointer"
                  >
                    {visibleColumns["#"] && (
                      <td className="px-4 py-3">{index + 1}</td>
                    )}
                    {visibleColumns["Reference"] && (
                      <td className="px-4 py-3">{task.reference}</td>
                    )}
                    {visibleColumns["Name"] && (
                      <td className="px-4 py-3">{task.name}</td>
                    )}
                    {visibleColumns["Description"] && (
                      <td className="px-4 py-3">{task.description}</td>
                    )}
                    {visibleColumns["Notes"] && (
                      <td className="px-4 py-3">{task.notes}</td>
                    )}
                    {visibleColumns["Due Date"] && (
                      <td className="px-4 py-3 whitespace-nowrap w-28">
                        {task.due_date
                          ? new Date(task.due_date)
                              .toLocaleDateString("en-GB")
                              .replace(/\//g, "-")
                          : ""}
                      </td>
                    )}
                    {visibleColumns["Status"] && (
                      <td className="px-4 py-3 capitalize">{task.status}</td>
                    )}
                    {visibleColumns["Priority"] && (
                      <td className="px-4 py-3">{task.priority}</td>
                    )}
                    {visibleColumns["Image"] && (
                      <td className="px-4 py-3">{task.image}</td>
                    )}
                    {visibleColumns["Action"] && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button className="px-3 py-1 text-xs bg-indigo-500 text-white rounded hover:bg-indigo-600">
                            <LucideEye className="w-4 h-4 inline" />
                          </button>
                          <button
                            onClick={() => navigate(`/tasks/${task.id}/edit`)}
                            className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                          >
                            <LucideEdit className="w-4 h-4 inline" />
                          </button>
                          <button
                            onClick={() => handleDelete(task)}
                            className="px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                          >
                            <LucideTrash className="w-4 h-4 inline" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
