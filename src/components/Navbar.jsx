import { Link, useNavigate } from "react-router-dom"
import { useState } from "react"
import { LucideUser, LucideChevronDown, LucideLogOut, LucideLock, LucideLockOpen } from "lucide-react";



export default function Navbar() {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  //logout function
  function handlelogout() {
    localStorage.removeItem("token");
    window.location.href = "/login";
  }

return (


<div className="text-sm text-white w-full">
    
      {/* Navbar */}
      <nav className= "relative h-17.5 flex items-center justify-between px-4 md:px-6 py-4 bg-white text-gray-900 transition-all shadow">
        {/* Logo + Desktop Menu grouped left */}
        <div className="flex items-center gap-8">
          <Link to="/home" className="flex items-center gap-2 text-2xl font-bold text-red-600">
            <img src="/favicon.svg" alt="TaskMaster logo" className="h-8 w-8" />
            TaskMaster
          </Link>

        {/* Desktop Menu */}
        <ul className="hidden md:flex items-center space-x-8 md:pl-28">
          <li>
            <Link to="/home" className="hover:text-violet-600">
              Home
            </Link>
          </li>
          <li>
            <Link to="/projects" className="hover:text-violet-600">
              Projects
            </Link>
          </li>
          <li className="relative">
            <Link to="/tasks" className="hover:text-violet-600">
                Tasks
            </Link>
          </li>
        </ul>

        </div>

        {/* Desktop Dropdown */}
        <div className="relative md:inline hidden">

          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 bg-white hover:bg-gray-50 border border-gray-300 px-4 py-2 rounded-full active:scale-95 transition-all"
          >
            <LucideUser className="w-4 h-4 text-gray-400" />
            User
            <LucideChevronDown className="w-3 h-3 text-gray-400" />
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
              <ul className="py-1 text-gray-700">
                <li>
                  <button onClick={() => { setDropdownOpen(false); navigate("/change-password"); }} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-2">
                    <LucideLockOpen className="w-4 h-4 text-gray-400" />
                    Change P/word
                  </button>
                </li>
                <li>
                  <Link onClick={handlelogout}  className="w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-red-500">
                    <LucideLogOut className="w-4 h-4" />
                    LogOut
                  </Link>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          aria-label="menu-btn"
          type="button"
          className="menu-btn inline-block md:hidden active:scale-90 transition"
          onClick={() => setIsOpen(!isOpen)}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="30"
            height="30"
            viewBox="0 0 30 30"
          >
            <path d="M3 7a1 1 0 1 0 0 2h24a1 1 0 1 0 0-2zm0 7a1 1 0 1 0 0 2h24a1 1 0 1 0 0-2zm0 7a1 1 0 1 0 0 2h24a1 1 0 1 0 0-2z" />
          </svg>
        </button>

   
      </nav>
</div>

 );
}