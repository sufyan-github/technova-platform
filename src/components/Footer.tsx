import { Link } from "react-router-dom";
import { Cpu, MapPin } from "lucide-react";

const Footer = () => {
  return (
    <footer className="relative overflow-hidden border-t border-primary/15 bg-gradient-to-b from-card/50 to-background">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      <div aria-hidden="true" className="absolute -right-24 -top-24 size-72 rounded-full bg-technology-blue/[0.06] blur-3xl" />
      <div className="container relative py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Link to="/" aria-label="TechNova home" className="mb-5 inline-block overflow-hidden rounded-2xl border border-primary/15 shadow-[0_0_32px_-14px_hsl(var(--primary)/0.65)] transition-transform hover:-translate-y-0.5">
              <img
                src="/technova-profile.png"
                alt="TechNova — AI, IoT and Robotics"
                width={144}
                height={144}
                loading="lazy"
                className="size-36 object-cover"
              />
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Connecting learning, responsible innovation and partnerships for measurable impact across Bangladesh.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-4 text-foreground">Quick Links</h4>
            <div className="flex flex-col gap-2">
              {["About", "Projects", "Events", "Partners", "Opportunities", "Team", "Gallery"].map((link) => (
                <Link
                  key={link}
                  to={`/${link.toLowerCase()}`}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  {link}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-4 text-foreground">Where we work</h4>
            <div className="flex flex-col gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-2"><MapPin size={14} className="text-primary" /> Bangladesh</span>
              <span>Verified contact channels will appear here before public launch.</span>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-4 text-foreground">Our model</h4>
            <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary/[0.06] p-4 text-sm text-muted-foreground">
              <Cpu size={18} className="mt-0.5 shrink-0 text-primary" />
              <span>Two wings—Learning and Innovation—with Partnership, Events and Policy as one shared spine.</span>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border/50 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} TechNova. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
