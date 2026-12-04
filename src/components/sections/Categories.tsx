import React from "react";
import Link from "next/link";

function CategoryTile({
  href,
  label,
  img,
  className = "h-[32vh] sm:h-[45vh]",
  position = "bg-center",
}: {
  href: string;
  label: string;
  img: string;
  className?: string;
  position?: string;
}) {
  return (
    <Link
      href={href}
      className={`group relative block overflow-hidden bg-cover ${position} ${className}`}
      style={{ backgroundImage: `url(${img})` }}
    >
      <div className="absolute inset-0 bg-black/15 group-hover:bg-black/30 transition-colors" />
      <span className="font-retro text-xs sm:text-base md:text-lg uppercase font-medium px-2.5 py-1.5 sm:px-4 sm:py-2.5 bg-[#0066FF]/90 text-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap group-hover:bg-[#0066FF] transition-colors">
        {label}
      </span>
    </Link>
  );
}

export default function Categories() {
  return (
    <section id="categories" className="mx-3 grid grid-cols-1 md:grid-cols-3 gap-2.5">
      <div className="flex flex-col gap-2.5">
        <CategoryTile
          href="/jewelry"
          label="JEWELRY"
          img="https://images.unsplash.com/photo-1710204725489-7146f68493a8?q=80&w=1035&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
        />
        <CategoryTile
          href="/decor"
          label="DECOR"
          img="https://images.unsplash.com/photo-1572316299410-8b070c5e08bd?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
        />
      </div>

      <div className="h-[45vh] md:h-auto">
        <CategoryTile
          href="/clothes"
          label="CLOTHES"
          img="https://images.unsplash.com/photo-1564386506169-130519bf4dc9?q=80&w=654&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
          className="h-full"
          position="bg-center"
        />
      </div>

      <div className="grid grid-rows-2 gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <CategoryTile
            href="/essentials"
            label="ESSENTIALS"
            img="https://images.unsplash.com/photo-1644319470079-66b9b0e28327?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
          />
          <CategoryTile
            href="/accessories"
            label="ACCESSORIES"
            img="https://images.unsplash.com/photo-1636544214591-0e3281375c09?q=80&w=774&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
          />
        </div>
        <CategoryTile
          href="/artifacts"
          label="ARTIFACTS"
          img="https://images.unsplash.com/photo-1719169395513-c48ad5d43cb0?q=80&w=1014&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
          className="h-[45vh] md:h-full"
        />
      </div>
    </section>
  );
}
