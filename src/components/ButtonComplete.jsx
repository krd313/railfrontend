import { LucideCheck, LucideCheckCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ButtonComplete({
    showLabel = true,
    doubleCheck = false,
    iconClassName = "w-3 h-3",
    buttonClassName = "",
    onClick,
}) {
    const navigate = useNavigate();
    const Icon = doubleCheck ? LucideCheckCheck : LucideCheck;

    return (
        <button
            type="button"
            onClick={onClick ?? (() => navigate(-1))}
            className={`flex items-center gap-1 border border-gray-500/30 px-2 py-1 text-sm text-gray-700 rounded bg-green-100 hover:text-green-500 hover:bg-green-500/10 hover:border-green-500 active:scale-80 transition ${buttonClassName}`.trim()}
        >
            <Icon className={iconClassName} />
            {showLabel && <span>Complete</span>}
        </button>
    );
}