"use client";

import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

const features = [
  { title: "Conversation", description: "Ask questions and work through ideas in a chat interface." },
  { title: "Code", description: "Generate code suggestions from natural-language prompts." },
  { title: "Images", description: "Turn descriptions into generated images." },
  { title: "Media", description: "Create music and video with connected AI services." },
];

export const LandingContent = () => (
  <section className="px-10 pb-20">
    <h2 className="text-center text-4xl text-white font-extrabold mb-10">What you can create</h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {features.map((feature) => (
        <Card key={feature.title} className="bg-[#192339] border-none text-white">
          <CardHeader><CardTitle>{feature.title}</CardTitle></CardHeader>
          <CardContent className="text-zinc-300">{feature.description}</CardContent>
        </Card>
      ))}
    </div>
  </section>
);

export default LandingContent;
