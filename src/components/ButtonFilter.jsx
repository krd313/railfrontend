import { LucideEye } from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";

export default function ButtonFilter({
    columns = [],
    visibleColumns = {},
    onToggle,
    showLabel = true,
    iconClassName = "w-3 h-3",
    buttonClassName = "",
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const timerRef = useRef(null);

    const resetTimer = useCallback(() => {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setOpen(false), 5000);
    }, []);

    useEffect(() => {
        if (open) resetTimer();
        return () => clearTimeout(timerRef.current);
    }, [open, resetTimer]);

    useEffect(() => {
        function handleClickOutside(e) {
            if (ref.current && !ref.current.contains(e.target)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className={`flex items-center gap-1 border border-gray-500/30 px-2 py-1 text-sm text-gray-700 rounded bg-blue-100 hover:text-blue-500 hover:bg-blue-500/10 hover:border-blue-500 active:scale-80 transition ${buttonClassName}`.trim()}
            >
                <LucideEye className={iconClassName} />
                {showLabel && <span>Columns</span>}
            </button>

            {open && (
                <div
                    className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-2"
                    onMouseMove={resetTimer}
                >
                    {columns.map((col) => (
                        <label key={col} className="flex items-center gap-2 px-4 py-1.5 hover:bg-gray-50 cursor-pointer text-sm text-gray-700">
                            <input
                                type="checkbox"
                                checked={visibleColumns[col] !== false}
                                onChange={() => { onToggle(col); resetTimer(); }}
                                className="accent-indigo-500"
                            />
                            {col}
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}
