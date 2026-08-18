import s from "../styles/stylesheet.module.css";
import ButtonBack from "./ButtonBack";


export default function FormLayout({ children, title }) {
  return (
    <div className="flex h-screen bg-gray-100">
      <main className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between">
        <h1 className={s.h2}>{title}</h1>
        <div className="flex gap-2">
        <ButtonBack />
        </div>
        </div>
        {children}
      </main>
    </div>
  );
}