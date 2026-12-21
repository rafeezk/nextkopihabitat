import "./LoadingScreen.css";

export default function LoadingScreen() {
  return (
    <div
      className="
        min-h-screen w-full
        flex items-center justify-center
        bg-[#F3F4F6] dark:bg-[#221f1f]
        transition-colors duration-300
      "
      role="status"
      aria-label="Memuat Kopi Habitat"
    >
      <h1 className="kh-loading-text">
        NewLight
        {/* kopihabitat. */}
      </h1>
    </div>
  );
}
