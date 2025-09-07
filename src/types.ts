export type Repo = {
  id: number;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  owner: { login: string; avatar_url: string; html_url: string };
  updated_at: string;
};

export type SearchResponse = {
  total_count: number;
  incomplete_results: boolean;
  items: Repo[];
};
