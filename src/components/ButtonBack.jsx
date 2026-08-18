import { useNavigate } from "react-router-dom";
import { LucideArrowLeft } from "lucide-react";

export default function ButtonBack() {
    const navigate = useNavigate();
    return (
        <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1 border border-gray-500/30 px-2 py-1 text-sm text-gray-700 rounded bg-green-100 hover:text-green-500 hover:bg-green-500/10 hover:border-green-500 active:scale-80 transition">
            <LucideArrowLeft className="w-3 h-3" />
            <span>Back</span>
        </button>
    );
}