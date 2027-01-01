// THE LISTS UNDER RESEARCH AND PROJECTS. Changes occasionally. Shown in this order.
// - section is 'research' or 'projects'.
// - id is the end of its address (/dreamai2).
// - text, art, and poster are optional. text has one paragraph per line, and "- " starts a bullet.
//   art is a picture file, and poster is a wide picture under the header, in two sizes.
// - The pages of the hour project and Mostly Movies are in the projects folder. Their words are in index.html
//   (the hour project) and projects/movies/movies.html.
const PROJECTS = [
  {
    id: 'dreamai2',
    section: 'research',
    title: 'DreamAI2: An Imputation Tool for Data-Independent Acquisition Proteomics Data',
    date: 'Published Nov 2026',
    line: 'Prof. Pei Wang and Dr. Weiping Ma at Mount Sinai',
    link: {
      text: 'Read the paper in Bioinformatics Advances',
      url: 'https://academic.oup.com/bioinformaticsadvances/article/6/1/vbag312/9070302',
    },
    art: 'research/cells.svg',
    poster: {
      small: 'research/dreamai2-poster-small.webp',
      large: 'research/dreamai2-poster.webp',
      alt: 'Research poster: DreamAI2, by Jessica Ren, Vlad Petyuk, Tao Liu, Pei Wang, and Weiping Ma. It benchmarks seven imputation algorithms and four ensembles on label-free DIA data from melanoma tumors, and concludes that ensembles outperform individual algorithms.',
    },
  },
  {
    id: 'hours',
    section: 'projects',
    title: 'A Year, Hour by Hour',
    date: 'Jan 2027',
    line: 'I logged what I did every hour of 2026, from high school to college: 8,760 hours across ten categories.',
  },
  {
    id: 'mostly-movies',
    section: 'projects',
    title: 'Mostly Movies',
    date: 'Dec 2026',
    line: '556 films, one “critic.” Every rating I have given on Letterboxd.',
  },
];
