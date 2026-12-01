import { forwardRef } from "react";
import { Link } from "react-router-dom";
import logoLeaf from "@/assets/logo-leaf.png";

const Footer = forwardRef<HTMLElement>((_, ref) => {
  const links = {
    "Care Assistant": [
      { label: "Home Page", href: "/" },
      { label: "Diagnose Plant", href: "/diagnose" },
      { label: "My Care Plan", href: "/care-plan" },
      { label: "Free PDF Generator", href: "/free-pdf" },
    ],
    "Care Guides": [
      { label: "Plant Guides Hub", href: "/guides" },
      { label: "Watering Science", href: "/guides?article=survival-guide&day=0" },
      { label: "Light Engineering", href: "/guides?article=survival-guide&day=1" },
      { label: "Soil Architecture", href: "/guides?article=survival-guide&day=2" },
    ],
    "Support & Legal": [
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
      { label: "Restore Pro", href: "/restore" },
    ],
  };

  return (
    <footer ref={ref} className="ph-footer py-12 md:py-16 mt-auto">
      <div className="ph-shell">
        <div className="grid grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-5 gap-y-8 mb-10">
          <div className="col-span-2 lg:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-3">
              <img src={logoLeaf} alt="PlantasticHaven" width={28} height={28} className="w-7 h-7" />
              <span className="font-heading text-xl font-bold text-white">
                Plantastic<span className="text-[#d9e8bb]">Haven</span>
              </span>
            </Link>
            <p className="text-sm text-[#e1ebdd] leading-relaxed max-w-xs">
              Free plant checklists with no account. An optional one-time Pro workspace keeps your garden and lesson progress.
            </p>
          </div>
          {Object.entries(links).map(([category, items]) => (
            <div key={category}>
              <h4 className="font-semibold text-white text-sm mb-3">{category}</h4>
              <ul className="space-y-1.5">
                {items.map((item) => (
                  <li key={item.label}>
                    {item.href.startsWith("#") ? (
                      <a href={item.href} className="text-sm leading-relaxed">
                        {item.label}
                      </a>
                    ) : (
                      <Link to={item.href} className="text-sm leading-relaxed">
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/20 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-[#d0dfcf]">© 2026 PlantasticHaven. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
});

Footer.displayName = "Footer";

export default Footer;
