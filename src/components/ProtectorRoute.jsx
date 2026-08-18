export default function ProtectorRoute({ children }) {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/login";
        return null;
    }
    return children;
}