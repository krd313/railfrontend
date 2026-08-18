import { Link } from "react-router-dom";
import { LucidePlus } from "lucide-react";

export default function ButtonAdd({ to, onClick, type = "button" }) {
    const className = "flex items-center gap-1 border border-gray-500/30 px-2 py-1 text-sm text-gray-700 rounded bg-green-100 hover:text-green-500 hover:bg-green-500/10 hover:border-green-500 active:scale-80 transition";

    if (onClick) {
        return (
            <button type={type} onClick={onClick} className={className}>
                <LucidePlus className="w-3 h-3" />
                <span>Add</span>
            </button>
        );
    }

    return (
        <Link to={to} className={className}>
            <LucidePlus className="w-3 h-3" />
            <span>Add</span>
        </Link>
    );
}