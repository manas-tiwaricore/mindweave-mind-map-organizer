import { MindNode } from "./types";
import { normalizeRawTree } from "./tree-utils";

export interface BrainstormPreset {
  id: string;
  title: string;
  category: string;
  centralTopic: string;
  rawText: string;
}

export const BRAINSTORM_PRESETS: BrainstormPreset[] = [
  {
    id: "campus",
    title: "Green Campus Initiative",
    category: "Group Project",
    centralTopic: "Sustainable Campus Plan",
    rawText: `- solar panels on library roof
- compost bins in dining halls
- bike-sharing station near dorms
- ban single-use plastic bottles at events
- student eco-ambassador club
- measure monthly electricity savings
- refillable water bottle stations
- poster campaign for dorm recycling
- rooftop herb garden run by volunteers
- apply for city sustainability grant
- survey students on bus route gaps
- track dining hall food waste reduction
- green hackathon with prizes`,
  },
  {
    id: "exam",
    title: "Exam Prep Strategy",
    category: "Study Notes",
    centralTopic: "Finals Week Study Plan",
    rawText: `- summarize lecture notes by chapter
- spaced repetition flashcards for formulas
- past papers under timed conditions
- study group every Wednesday at 6pm
- Pomodoro 25/5 focus blocks
- list weak topics before starting
- sleep 7.5 hours every night
- prep snacks and water desk setup
- office hours for chapter 4 proofs
- teach concepts aloud to a friend
- avoid phone notifications during blocks
- quick morning review on exam day`,
  },
  {
    id: "essay",
    title: "Industrial Revolution Essay",
    category: "History Essay",
    centralTopic: "The Industrial Revolution",
    rawText: `- steam engine transformed factories
- rapid urbanization and crowded tenements
- child labor in coal mines and textile mills
- rise of labor unions and worker strikes
- spinning jenny and power loom inventions
- railroad expansion connected markets
- coal mining polluted rivers and air
- growth of the urban middle class
- Factory Act of 1833 reforms
- agricultural enclosure displaced rural farmers
- telegraph sped up global trade news
- long-term shift to fossil-fuel economies`,
  },
];

export const INITIAL_DEMO_TREE: MindNode = normalizeRawTree({
  label: "Sustainable Campus Plan",
  children: [
    {
      label: "Energy & Infrastructure",
      children: [
        {
          label: "Renewable Power",
          children: [
            { label: "Solar panels on library roof" },
            { label: "Track monthly electricity savings" },
          ],
        },
        {
          label: "Mobility & Access",
          children: [
            { label: "Bike-sharing station near dorms" },
            { label: "Survey students on bus route gaps" },
          ],
        },
      ],
    },
    {
      label: "Waste & Dining",
      children: [
        { label: "Compost bins in dining halls" },
        { label: "Ban single-use plastic at events" },
        { label: "Refillable water bottle stations" },
        { label: "Track dining hall food waste" },
      ],
    },
    {
      label: "Student Engagement",
      children: [
        { label: "Eco-ambassador club" },
        { label: "Dorm recycling poster campaign" },
        { label: "Volunteer rooftop herb garden" },
        { label: "Green hackathon with prizes" },
      ],
    },
    {
      label: "Funding & Measurement",
      children: [
        { label: "Apply for city sustainability grant" },
        { label: "Publish semester impact report" },
      ],
    },
  ],
});
