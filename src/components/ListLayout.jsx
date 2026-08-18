import React from "react"
import s from "../styles/stylesheet.module.css";
import ButtonAdd from "./ButtonAdd";
import ButtonFilter from "./ButtonFilter";
import ListSearch from "./ListSearch";
import { LucideCheckCheck } from "lucide-react";

export default function ListLayout({ children, title, addTo, filterColumns, visibleColumns, onToggleColumn, search, onSearch, hideCompleted, onToggleHideCompleted }) {
  return (
    <div className="flex h-screen bg-gray-100">
      <main className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between">
        <h1 className={s.h2}>{title}</h1>
        <div className="flex gap-2 items-center">
        <ButtonAdd to={addTo}></ButtonAdd>
        <ListSearch value={search ?? ""} onChange={onSearch ?? (() => {})} />
        {onToggleHideCompleted && (
          <button
            onClick={onToggleHideCompleted}
            title={hideCompleted ? "Show completed" : "Hide completed"}
            className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-medium border transition-colors ${hideCompleted ? "bg-green-500 text-white border-green-500 hover:bg-green-600" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-100"}`}
          >
            <LucideCheckCheck className="w-4 h-4" />
          </button>
        )}
        <ButtonFilter columns={filterColumns} visibleColumns={visibleColumns} onToggle={onToggleColumn}></ButtonFilter>
        </div>
        </div>
        {children}
      </main>
    </div>
  );
}