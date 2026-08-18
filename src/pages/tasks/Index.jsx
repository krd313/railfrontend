import ListLayout from "../../components/ListLayout";
import React from "react";
import { useNavigate } from "react-router-dom";
import api from "../../axios";
import ColumnSort from "../../components/ColomnSort";
import { LucideDrill, LucideEdit, LucideEye, LucideTrash } from "lucide-react";
import Swal from "sweetalert2";

const columns = [
  "#",
  "Projects",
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

export function Tasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = React.useState([]);
  const [projects, setProjects] = React.useState({});
  const [search, setSearch] = React.useState("");
  const [sortColumn, setSortColumn] = React.useState("Projects");
  const [sortDirection, setSortDirection] = React.useState("asc");
  const [hideCompleted, setHideCompleted] = React.useState(true);
  const [visibleColumns, setVisibleColumns] = React.useState(() => {
    try {
      const saved = localStorage.getItem("tasks_visibleColumns");
      if (saved) return JSON.parse(saved);
    } catch {}
    return Object.fromEntries(columns.map((col) => [col, true]));
  });

  const fetchTasks = async () => {
    try {
      const response = await api.get("/tasks");
      setTasks(response.data);
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await api.get("/projects");
      const map = Object.fromEntries(response.data.map((p) => [p.id, p.name]));
      setProjects(map);
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  };

  React.useEffect(() => {
    fetchTasks();
    fetchProjects();
  }, []);

  const handleSort = (col) => {
    if (sortColumn === col) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(col);
      setSortDirection("asc");
    }
  };

  const sortedTasks = React.useMemo(() => {
    const filtered = tasks
      .filter((t) => !hideCompleted || t.status?.toLowerCase() !== "completed")
      .filter(
        (t) =>
          !search ||
          [
            t.name,
            t.description,
            t.notes,
            t.status,
            t.reference,
            projects[t.project_id],
          ].some((v) => v?.toLowerCase().includes(search.toLowerCase())),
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
    return [...filtered].sort((a, b) => {
      const valA =
        sortColumn === "Projects"
          ? (projects[a.project_id] ?? "")
          : (a[key] ?? "");
      const valB =
        sortColumn === "Projects"
          ? (projects[b.project_id] ?? "")
          : (b[key] ?? "");
      return sortDirection === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [tasks, projects, search, sortColumn, sortDirection, hideCompleted]);

  const toggleColumn = (col) => {
    setVisibleColumns((prev) => {
      const updated = { ...prev, [col]: !prev[col] };
      localStorage.setItem("tasks_visibleColumns", JSON.stringify(updated));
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

  const visibleCols = columns.filter((col) => visibleColumns[col]);

  return (
    <ListLayout
      title="Tasks List"
      addTo="/tasks/create"
      filterColumns={columns}
      visibleColumns={visibleColumns}
      onToggleColumn={toggleColumn}
      search={search}
      onSearch={setSearch}
      hideCompleted={hideCompleted}
      onToggleHideCompleted={() => setHideCompleted((v) => !v)}
    >
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-160px)] rounded-lg shadow mt-4">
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
                      "Projects",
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
                  No tasks found.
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
                  {visibleColumns["Projects"] && (
                    <td className="px-4 py-3">
                      {projects[task.project_id] ?? task.project_id}
                    </td>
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
                    <td className="px-4 py-3">{task.status}</td>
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
                          {/* View */}
                        </button>
                        <button
                          onClick={() => navigate(`/tasks/${task.id}/edit`)}
                          className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                        >
                          <LucideEdit className="w-4 h-4 inline" />
                          {/* Edit */}
                        </button>
                        <button
                          onClick={() => handleDelete(task)}
                          className="px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                        >
                          <LucideTrash className="w-4 h-4 inline" />
                          {/* Delete */}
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
    </ListLayout>
  );
}

export default Tasks;
