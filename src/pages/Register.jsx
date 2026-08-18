import React from "react"
import { Link } from "react-router-dom";
import { LucideLock, LucideMail, LucideUser } from "lucide-react";
import api from "../axios";



export default function Register() {
    const [name, setName] = React.useState("");
    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");
    const [loading, setLoading] = React.useState(false);
    const [message, setMessage] = React.useState("");


    const handleSubmit = async(e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    if (!confirmPassword) {
        setMessage("Please confirm your password.");
        setLoading(false);
        return;
    }

    if (password !== confirmPassword) {
        setMessage("Passwords do not match.");
        setLoading(false);
        return;
    }

    try {
        const response = await api.post("/register", {
            name,
            email,
            password,
            password_confirmation: confirmPassword
        });

        const token  = response.data.access_token ?? response.data.token;
        localStorage.setItem("token", token);
        setMessage(response.data.message);

    } catch (error) {
        if (error.response && error.response.data) {
            const data = error.response.data;
            if (data.errors) {
                // Laravel validation errors: { field: ["message", ...] }
                const firstError = Object.values(data.errors)[0];
                setMessage(Array.isArray(firstError) ? firstError[0] : firstError);
            } else if (data.message) {
                setMessage(data.message);
            } else {
                setMessage("An error occurred. Please try again.");
            }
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
            <h2 className="text-2xl font-bold mb-9 text-center text-gray-800">Sign Up</h2>

            <div className="flex items-center my-2 border bg-indigo-500/5 border-gray-500/10 rounded gap-1 pl-2">

                <LucideUser className="w-4 h-4 text-gray-400" />
                <input 
                className="w-full outline-none bg-transparent py-2.5" 
                type="text"
                value={name}
                onChange={(e)=> setName(e.target.value)}
                placeholder="User Name" 
                required />
            </div>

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

            <div className="flex items-center mt-2 mb-4 border bg-indigo-500/5 border-gray-500/10 rounded gap-1 pl-2">
                <LucideLock className="w-4 h-4 text-gray-400" />
                <input 
                className="w-full outline-none bg-transparent py-2.5" 
                type="password"
                value={confirmPassword}
                onChange={(e)=> setConfirmPassword(e.target.value)}
                placeholder="Confirm Password" 
                required />
            </div>

            <button type="submit" className="w-full mb-3 bg-indigo-500 hover:bg-indigo-600/90 transition py-2.5 rounded text-white font-medium">{loading ? "Signing Up..." : "Sign Up"}</button>

            {message && <p className="text-center text-red-500">{message}</p>}


            <p className="text-center mt-4">Already have an account? <Link to="/login" className="text-blue-500 underline">Login</Link></p>
        </form>
        </div>
    )
}