import hero from "@/assets/hero-dientes.jpg";

export function Hero() {
  return (
    <div className="relative min-h-[380px] overflow-hidden border-l-2 border-role-strong/40 bg-accent md:min-h-0">
      <img
        src={hero}
        alt="Dos dientes caricatura: uno sano sonriendo y otro con caries bajo una lupa"
        width={1280}
        height={960}
        className="absolute inset-0 h-full w-full object-cover object-[center_75%]"
      />
      <h2 className="hero-title relative z-10 max-w-xl px-6 pt-6 text-3xl leading-tight sm:text-4xl lg:text-5xl">
        Dientitos tu mejor opción
      </h2>
    </div>
  );
}
