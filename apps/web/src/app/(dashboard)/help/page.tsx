import Link from "next/link";
import { BookOpen, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Help | Doth",
  description: "Guides for building, sharing and publishing apps with Doth.",
};

const articles = [
  {
    href: "/help/discover-vs-marketplace",
    title: "Discover vs Marketplace",
    description:
      "Deploy, Discover and Marketplace each share something different. Here is when to use each.",
  },
];

export default function HelpIndexPage() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 lg:py-12">
        <div className="mb-10">
          <h1 className="mb-3 text-3xl font-semibold tracking-tight text-foreground">Help</h1>
          <p className="text-muted-foreground">Guides for building, sharing and publishing apps with Doth.</p>
        </div>

        <div className="space-y-3">
          {articles.map((article) => (
            <Link
              key={article.href}
              href={article.href}
              className="flex items-start gap-4 rounded-xl border border-border bg-card p-5 hover:bg-accent transition-colors group"
            >
              <div className="mt-0.5 shrink-0 rounded-md bg-primary/10 p-1.5">
                <BookOpen className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground">
                  {article.title}
                </p>
                <p className="text-sm text-muted-foreground mt-1">{article.description}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
