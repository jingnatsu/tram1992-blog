export interface TimeQuote {
  text: string;
  author: string;
  /** The source is uncertain or the wording is a paraphrase: shown as "attributed to …". */
  attributed?: boolean;
}

/**
 * Quotes about time, knowledge and learning shown beside the hourglass (the /blogs banner
 * and the home page note); one is picked at random on each flip.
 */
export const timeQuotes: TimeQuote[] = [
  // Time
  { text: "Lost time is never found again.", author: "Benjamin Franklin" },
  { text: "Time is what we want most, but what we use worst.", author: "William Penn" },
  { text: "The two most powerful warriors are patience and time.", author: "Leo Tolstoy" },
  { text: "The time you enjoy wasting is not wasted time.", author: "Marthe Troly-Curtin" },
  { text: "Time is the most valuable thing a man can spend.", author: "Theophrastus" },
  {
    text: "All we have to decide is what to do with the time that is given us.",
    author: "J.R.R. Tolkien",
  },
  {
    text: "It is not that we have a short time to live, but that we waste a lot of it.",
    author: "Seneca",
  },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  {
    text: "Dost thou love life? Then do not squander time, for that's the stuff life is made of.",
    author: "Benjamin Franklin",
  },
  { text: "Time flies over us, but leaves its shadow behind.", author: "Nathaniel Hawthorne" },
  { text: "Don't count the days, make the days count.", author: "Muhammad Ali" },
  { text: "You may delay, but time will not.", author: "Benjamin Franklin" },

  // Knowledge
  { text: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
  {
    text: "The only true wisdom is in knowing you know nothing.",
    author: "Socrates",
    attributed: true,
  },
  { text: "Knowledge is power, but enthusiasm pulls the switch.", author: "Ivern Ball" },
  {
    text: "Real knowledge is to know the extent of one's ignorance.",
    author: "Confucius",
    attributed: true,
  },

  // Learning
  { text: "Stay hungry, stay foolish.", author: "Steve Jobs" },
  {
    text: "Live as if you were to die tomorrow. Learn as if you were to live forever.",
    author: "Mahatma Gandhi",
    attributed: true,
  },
  {
    text: "Education is not the filling of a pail, but the lighting of a fire.",
    author: "W. B. Yeats",
    attributed: true,
  },
  { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
];
