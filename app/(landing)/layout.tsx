const LandingLayout = ({ children }: { children: React.ReactNode }) => (
  <main className="min-h-full bg-background">
    <div className="mx-auto max-w-6xl">{children}</div>
  </main>
);

export default LandingLayout;
