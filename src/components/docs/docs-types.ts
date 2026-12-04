export interface DocsPageItem {
  href: string;
  title: string;
  index?: string;
}

export interface DocsPageGroup {
  id: string;
  label: string;
  items: DocsPageItem[];
}

export interface DocsHeading {
  level: 2 | 3;
  text: string;
  id: string;
}

export interface DocsPagerLink {
  href: string;
  label: string;
  title: string;
}
