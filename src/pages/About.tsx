import { motion } from "framer-motion";
import Layout from "@/components/Layout";
import SEO from "@/components/SEO";
import SectionHeading from "@/components/SectionHeading";
import { Target, Eye, Zap, Users, Award, BookOpen } from "lucide-react";

const values = [
  { icon: Zap, title: "Innovation", desc: "Pushing boundaries with cutting-edge IoT solutions" },
  { icon: Users, title: "Collaboration", desc: "Working together to achieve extraordinary results" },
  { icon: BookOpen, title: "Learning", desc: "Continuous growth through hands-on experience" },
  { icon: Award, title: "Excellence", desc: "Striving for the highest quality in everything" },
];

const workAreas = [
  { title: "Hands-on Projects", desc: "Design connected devices and systems around real needs." },
  { title: "Research", desc: "Explore IoT, embedded computing, sensing, AI, and communications." },
  { title: "Workshops & Training", desc: "Share practical skills through guided, peer-led learning." },
  { title: "Competitions", desc: "Prepare multidisciplinary teams to test ideas beyond the classroom." },
  { title: "Open Collaboration", desc: "Connect students, researchers, alumni, communities, and industry." },
  { title: "Career Community", desc: "Build leadership, documentation, teamwork, and professional practice." },
];

const About = () => {
  return (
    <Layout>
      <SEO title="About TechNova" description="Learn how TechNova connects learning, responsible innovation and partnerships across Bangladesh." path="/about" />
      <section className="py-20">
        <div className="container">
          <SectionHeading level={1} title="About TechNova" subtitle="Learning and innovation, connected by partnership" />

          <div className="max-w-3xl mx-auto space-y-6 text-muted-foreground leading-relaxed mb-16">
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
              TechNova is a Bangladesh-focused technology organisation with two connected wings: Learning builds practical capability, while Innovation turns that capability into products, research and solutions.
            </motion.p>
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.1 }}>
              Partnership, events and policy form one shared spine. This model connects students, trainers, institutions, researchers, communities, industry and government around accountable outcomes.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto mb-20">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="p-8 rounded-xl glass"
            >
              <Target className="text-primary mb-4" size={32} />
              <h3 className="font-display text-lg font-bold tracking-wider text-primary mb-3">Mission</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• Expand access to practical technology learning</li>
                <li>• Turn real needs into responsible engineering work</li>
                <li>• Connect institutions with mentors and delivery partners</li>
                <li>• Measure outcomes transparently</li>
              </ul>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="p-8 rounded-xl glass"
            >
              <Eye className="text-accent mb-4" size={32} />
              <h3 className="font-display text-lg font-bold tracking-wider text-accent mb-3">Vision</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Build a trusted national platform where learning creates capability, capability creates innovation and partnership carries proven solutions to more communities.
              </p>
            </motion.div>
          </div>

          <SectionHeading title="What We Do" subtitle="A practical bridge between academic learning, research, and real-world collaboration" />
          <div className="mb-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{workAreas.map((area) => <article key={area.title} className="rounded-xl glass p-5"><h3 className="font-semibold text-primary">{area.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{area.desc}</p></article>)}</div>

          <SectionHeading title="Our Values" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {values.map((v, i) => (
              <motion.div
                key={v.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-5 rounded-xl glass text-center"
              >
                <v.icon className="mx-auto mb-3 text-primary" size={24} />
                <h4 className="font-semibold text-sm text-foreground mb-1">{v.title}</h4>
                <p className="text-xs text-muted-foreground">{v.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default About;
