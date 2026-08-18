import { LucideMoveDown, LucideMoveUp, LucideMoveVertical } from "lucide-react";



function ColumnSort({ column, sortColumn, sortDirection, onSort }) {
  const isActive = sortColumn === column;

  return (
    <button
      type="button"
      onClick={() => onSort(column)}
      className="ml-1 inline-flex text-gray-400 hover:text-gray-700 transition"
    >
      {!isActive && <LucideMoveVertical className="w-3 h-3" />}
      {isActive && sortDirection === "asc" && <LucideMoveUp className="w-3 h-3 text-indigo-500" />}
      {isActive && sortDirection === "desc" && <LucideMoveDown className="w-3 h-3 text-indigo-500" />}
    </button>
  );
}

export default ColumnSort;