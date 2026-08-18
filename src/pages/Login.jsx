import React from "react"
import { Link, useNavigate } from "react-router-dom";
import { LucideLock, LucideMail } from "lucide-react";
import api from "../axios";




export default function Login() {



    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [loading, setLoading] = React.useState(false);
    const [message, setMessage] = React.useState("");
    const navigate = useNavigate();

    const handleSubmit = async(e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");

        try {
            const response = await api.post("/login", {
                email,
                password
            });

            const token  = response.data.access_token ?? response.data.token;
            localStorage.setItem("token", token);

            // Try to get user_id from login response first
            let userId = response.data.user?.id ?? response.data.id ?? response.data.user_id ?? null;

            // If not in response, fetch from /api/user
            if (!userId) {
                try {
                    const userRes = await api.get("/user");
                    userId = userRes.data?.id ?? userRes.data?.data?.id ?? null;
                } catch {}
            }

            if (userId) localStorage.setItem("user_id", String(userId));
            navigate("/projects");

        } catch (error) {
            if (error.response && error.response.data && error.response.data.message) {
                setMessage(error.response.data.message);
            } else {
                setMessage("An error occurred. Please try again.");
            }

        }finally {
            setLoading(false);
        }


    }

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <form  onSubmit={handleSubmit} className="bg-white text-gray-500 max-w-85 w-full mx-4 md:p-6 p-4 py-8 text-left text-sm rounded-xl shadow-[0px_0px_10px_0px] shadow-black/10">
            <h2 className="text-2xl font-bold mb-9 text-center text-gray-800">Login In</h2>

            <div className="flex items-center my-2 border bg-indigo-500/5 border-gray-500/10 rounded gap-1 pl-2">

                <LucideMail className="w-4 h-4 text-gray-400" />
                <input 
                className="w-full outline-none bg-transparent py-2.5" 
                type="email"
                value={email}
                onChange={(e)=> setEmail(e.target.value)}
                placeholder="Email" 
                required />
            </div>

            <div className="flex items-center mt-2 mb-4 border bg-indigo-500/5 border-gray-500/10 rounded gap-1 pl-2">
                <LucideLock className="w-4 h-4 text-gray-400" />
                <input 
                className="w-full outline-none bg-transparent py-2.5" 
                type="password"
                value={password}
                onChange={(e)=> setPassword(e.target.value)}
                placeholder="Password" 
                required />
            </div>

            <button type="submit" className="w-full mb-3 bg-indigo-500 hover:bg-indigo-600/90 transition py-2.5 rounded text-white font-medium">{loading ? "Submitting..." : "Log In"}</button>

            {message && <p className="text-center text-red-500">{message}</p>}


            <p className="text-center mt-4">Don't have an account? <Link to="/register" className="text-blue-500 underline">Signup</Link></p>
        </form>
        </div>
    )
}