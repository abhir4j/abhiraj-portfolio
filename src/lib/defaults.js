// Seed the private editor on its first save. Existing blog URLs are permanent.
export const sections = ['about', 'projects', 'writing'];
export const colors = { Ink: '#111111', Cobalt: '#1c40b0', Pine: '#165744', Plum: '#683458' };

export function initialSite(legacy, originals) {
  return {
    version: 1,
    profile: {
      name: 'Abhiraj Singh',
      tagline: 'Web Developer, Competitive Programmer, and Tech Enthusiast.',
      links: [
        ['GitHub', 'https://github.com/abhir4j/'],
        ['Instagram', 'https://instagram.com/ar4mbh/'],
        ['YouTube', 'https://www.youtube.com/@ar4mbh/'],
        ['LeetCode', 'https://leetcode.com/u/abhirajsingh38/'],
        ['CodeChef', 'https://www.codechef.com/users/abhirajsingh38/'],
        ['Codeforces', 'https://codeforces.com/profile/ar4mbh/'],
      ],
      intro: "I am a 19-year-old from India and I am currently a senior studying Computer Science at ______. I am frequently known by my username abhirajsingh38.\n\nI have been programming since I was 10 years old and I absolutely love it. I also have a lot of experience in Full-Stack Web Development. I am now interested in startups and it will very likely be my future career!",
      about: `Hello! I'm **Abhiraj Singh**. I am an engineering student with a deep-rooted passion for computer science, software engineering, and competitive programming.

My journey in technology started with a simple curiosity about how things work on the web, which quickly evolved into a dedicated pursuit of mastering data structures, algorithms, and modern web frameworks.

### Technical Arsenal

**Languages:** C++, Python, JavaScript, HTML/CSS

**Frameworks:** Node.js, Express, React

**Tools:** Git, GitHub, Linux, VS Code

### What Drives Me

Whether I'm debugging a complex full-stack application, participating in a Codeforces contest, or just exploring new open-source technologies, I am driven by the constant need to learn and optimize. I believe in writing clean, maintainable code and building products that make a real impact.`,
      aboutTitle: 'About Me', projectsTitle: 'Projects', blogTitle: 'Blog',
      writingTitle: 'Latest Writing', readLabel: 'Read More', blogLabel: 'View All Blogs',
      order: [...sections], hidden: [], color: 'Ink', latest: 1,
    },
    projects: [
      { id: 'arcwire', title: 'Arcwire', description: 'Sketch architecture diagrams and write Markdown notes side by side in a local-first workspace.', tags: 'Diagrams, Markdown', repo: 'https://github.com/abhir4j/Arcwire', demo: '' },
      { id: 'layerbook', title: 'Layerbook', description: 'An engineering library with hands-on courses, short tutorials and downloadable resources.', tags: 'Learning, Web development', repo: 'https://github.com/abhir4j/layerbook', demo: '' }
    ],
    posts: [...legacy.map(post => ({ ...post, id: 'blog/' + post.slug })), ...originals],
  };
}
