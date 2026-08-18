
import { LucideSearch, LucideX } from "lucide-react";

export default function ListSearch({ value, onChange }) {
    return (
        <div className="relative flex items-center">
            <LucideSearch className="absolute left-2 w-3 h-3 text-gray-400 pointer-events-none" />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Search..."
                className="pl-6 pr-6 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-indigo-400 w-48"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    className="absolute right-2 text-gray-400 hover:text-gray-600"
                >
                    <LucideX className="w-3 h-3" />
                </button>
            )}
        </div>
    );
}