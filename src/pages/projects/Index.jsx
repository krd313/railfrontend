import ListLayout from "../../components/ListLayout";
import React from "react";
import { useNavigate } from "react-router-dom";
import api from "../../axios";
import ColumnSort from "../../components/ColomnSort";
import { LucideDrill, LucideEdit, LucideEye, LucideTrash } from "lucide-react";
import Swal from "sweetalert2";

const columns = [
  "#",
  "Name",
  "Description",
  "Notes",
  "Due Date",
  "Status",
  "Priority",
  "Image",
  "Action",
];

export function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = React.useState([]);
  const [search, setSearch] = React.useState("");
  const [sortColumn, setSortColumn] = React.useState("Name");
  const [sortDirection, setSortDirection] = React.useState("asc");
  const [hideCompleted, setHideCompleted] = React.useState(true);
  const [visibleColumns, setVisibleColumns] = React.useState(() => {
    try {
      const saved = localStorage.getItem("projects_visibleColumns");
      if (saved) return JSON.parse(saved);
    } catch {}
    return Object.fromEntries(columns.map((col) => [col, true]));
  });

  const handleDelete = async (project) => {
    const result = await Swal.fire({
      title: "Delete Project?",
      text: `"${project.name}" will be permanently deleted.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it!",
    });
    if (!result.isConfirmed) return;
    try {
      await api.delete(`/projects/${project.id}`);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      Swal.fire({
        title: "Deleted!",
        text: "Project has been deleted.",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire(
        "Error",
        error.response?.data?.message ?? "Failed to delete project.",
        "error",
      );
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await api.get("/projects");
      setProjects(response.data);
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  };

  React.useEffect(() => {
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

  const sortedProjects = React.useMemo(() => {
    const filtered = projects
      .filter((p) => !hideCompleted || p.status?.toLowerCase() !== "completed")
      .filter(
        (p) =>
          !search ||
          [p.name, p.description, p.notes, p.status].some((v) =>
            v?.toLowerCase().includes(search.toLowerCase()),
          ),
      );
    if (!sortColumn) return filtered;
    const keyMap = {
      Name: "name",
      "Due Date": "due_date",
      Status: "status",
      Priority: "priority",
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
  }, [projects, search, sortColumn, sortDirection, hideCompleted]);

  const toggleColumn = (col) => {
    setVisibleColumns((prev) => {
      const updated = { ...prev, [col]: !prev[col] };
      localStorage.setItem("projects_visibleColumns", JSON.stringify(updated));
      return updated;
    });
  };

  const visibleCols = columns.filter((col) => visibleColumns[col]);

  return (
    <ListLayout
      title="Projects List"
      addTo="/projects/create"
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
                    {["Name", "Due Date", "Status", "Priority"].includes(
                      col,
                    ) && (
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
            {projects.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleCols.length}
                  className="text-center py-6 text-gray-400"
                >
                  No projects found.
                </td>
              </tr>
            ) : (
              sortedProjects.map((project, index) => (
                <tr
                  key={project.id}
                  onDoubleClick={() =>
                    navigate(`/projects/${project.id}/tasks`)
                  }
                  className="border-t hover:bg-[#EDEDED] transition-colors cursor-pointer"
                >
                  {visibleColumns["#"] && (
                    <td className="px-4 py-3">{index + 1}</td>
                  )}
                  {visibleColumns["Name"] && (
                    <td className="px-4 py-3">{project.name}</td>
                  )}
                  {visibleColumns["Description"] && (
                    <td className="px-4 py-3">{project.description}</td>
                  )}
                  {visibleColumns["Notes"] && (
                    <td className="px-4 py-3">{project.notes}</td>
                  )}
                  {visibleColumns["Due Date"] && (
                    <td className="px-4 py-3 whitespace-nowrap w-28">
                      {project.due_date
                        ? new Date(project.due_date)
                            .toLocaleDateString("en-GB")
                            .replace(/\//g, "-")
                        : ""}
                    </td>
                  )}
                  {visibleColumns["Status"] && (
                    <td className="px-4 py-3">{project.status}</td>
                  )}
                  {visibleColumns["Priority"] && (
                    <td className="px-4 py-3">{project.priority}</td>
                  )}
                  {visibleColumns["Image"] && (
                    <td className="px-4 py-3">{project.image}</td>
                  )}
                  {visibleColumns["Action"] && (
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            navigate(`/tasks/create?project_id=${project.id}`)
                          }
                          className="px-3 py-1 text-xs bg-amber-500 text-white rounded hover:bg-amber-600"
                        >
                          <LucideDrill className="w-4 h-4 inline" />
                          {/* Task */}
                        </button>
                        <button
                          onClick={() =>
                            navigate(`/projects/${project.id}/tasks`)
                          }
                          className="px-3 py-1 text-xs bg-indigo-500 text-white rounded hover:bg-indigo-600"
                        >
                          <LucideEye className="w-4 h-4 inline" />
                          {/* View */}
                        </button>
                        <button
                          onClick={() =>
                            navigate(`/projects/${project.id}/edit`)
                          }
                          className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                        >
                          <LucideEdit className="w-4 h-4 inline" />
                          {/* Edit */}
                        </button>
                        <button
                          onClick={() => handleDelete(project)}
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

export default Projects;
