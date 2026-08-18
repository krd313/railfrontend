import { Route, BrowserRouter as Router, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/projects/Index";
import Tasks from "./pages/tasks/Index";
import Home from "./pages/Home";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Create from "./pages/projects/Create";
import Update from "./pages/projects/Update";
import TasksCreate from "./pages/tasks/Create";
import TasksUpdate from "./pages/tasks/Update";
import ProjectsTasks from "./pages/projects/ProjectsTasks";
import ChangePassword from "./pages/ChangePassword";
import ProtectorRoute from "./components/ProtectorRoute";
import { Toaster } from "react-hot-toast";

function Layout() {
  const location = useLocation();
  const hideNavbar = ["/login", "/register"].includes(location.pathname);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token && !localStorage.getItem("user_id")) {
      import("./axios").then(({ default: api }) => {
        api.get("/user").then((res) => {
          const uid = res.data?.id ?? res.data?.data?.id ?? null;
          if (uid) localStorage.setItem("user_id", String(uid));
        }).catch(() => {});
      });
    }
  }, []);

  return (
    <>
      {!hideNavbar && <Navbar />}
      <Routes>
        
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />



        <Route path="/home" element={<ProtectorRoute><Home /></ProtectorRoute>} />
        <Route path="/dashboard" element={<ProtectorRoute><Dashboard /></ProtectorRoute>} />
        <Route path="/projects" element={<ProtectorRoute><Projects /></ProtectorRoute>} />
        <Route path="/projects/create" element={<ProtectorRoute><Create /></ProtectorRoute>} />
        <Route path="/projects/:id/edit" element={<ProtectorRoute><Update /></ProtectorRoute>} />
        <Route path="/projects/:id/tasks" element={<ProtectorRoute><ProjectsTasks /></ProtectorRoute>} />
        <Route path="/tasks" element={<ProtectorRoute><Tasks /></ProtectorRoute>} />
        <Route path="/tasks/create" element={<ProtectorRoute><TasksCreate /></ProtectorRoute>} />
        <Route path="/tasks/:id/edit" element={<ProtectorRoute><TasksUpdate /></ProtectorRoute>} />
        <Route path="/change-password" element={<ProtectorRoute><ChangePassword /></ProtectorRoute>} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Layout />
    </Router>
  );
}

export default App;