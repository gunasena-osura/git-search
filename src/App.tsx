import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pagination } from "./components/Pagination";
import type { Repo, SearchResponse } from "./types";
import { MAX_RESULTS, TOKEN_KEY, clamp, formatDateTime, formatNumber } from "./utils";
import "./styles.css";
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { Avatar, Box, Button, CardActionArea, CardActions, CardHeader, Chip, Grid, Stack, Tooltip, Typography } from "@mui/material";
import StarIcon from '@mui/icons-material/Star';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CallSplitIcon from '@mui/icons-material/CallSplit';
import UpdateIcon from '@mui/icons-material/Update';


export default function App() {
  const [query, setQuery] = useState(new URLSearchParams(location.search).get("q") ?? "react");
  const [language, setLanguage] = useState(new URLSearchParams(location.search).get("lang") ?? "");
  const [sort, setSort] = useState<"bestmatch" | "stars" | "forks" | "updated">(
    (new URLSearchParams(location.search).get("sort") as any) || "bestmatch"
  );
  const [order, setOrder] = useState<"desc" | "asc">(
    (new URLSearchParams(location.search).get("order") as any) || "desc"
  );
  const [perPage, setPerPage] = useState(
    Number(new URLSearchParams(location.search).get("per_page")) || 10
  );
  const [page, setPage] = useState(
    Number(new URLSearchParams(location.search).get("page")) || 1
  );

  const [items, setItems] = useState<Repo[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) ?? "");
  const [showToken, setShowToken] = useState(false);

  useEffect(() => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }, [token]);

  const typingTimer = useRef<number | null>(null);

  const q = useMemo(() => {
    const terms: string[] = [];
    const text = query.trim();
    if (text) terms.push(text);
    if (!/in:/.test(text)) terms.push("in:name,description");
    if (language.trim()) terms.push(`language:${language.trim()}`);
    return terms.join(" ").trim() || "stars:>10000";
  }, [query, language]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("q", query);
    if (language) params.set("lang", language);
    if (sort) params.set("sort", sort);
    if (order) params.set("order", order);
    params.set("page", String(page));
    params.set("per_page", String(perPage));
    history.replaceState(null, "", `${location.pathname}?${params.toString()}`);
  }, [query, language, sort, order, page, perPage]);

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const url = new URL("https://api.github.com/search/repositories");
        url.searchParams.set("q", q);
        if (sort !== "bestmatch") url.searchParams.set("sort", sort);
        if (sort !== "bestmatch") url.searchParams.set("order", order);
        url.searchParams.set("page", String(page));
        url.searchParams.set("per_page", String(perPage));

        const res = await fetch(url.toString(), {
          headers: {
            Accept: "application/vnd.github+json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          signal: controller.signal,
        });

        if (!res.ok) {
          if (res.status === 422) {
            // GitHub returns 422 when query is empty or invalid
            setItems([]);
            setTotalCount(0);
            setError("We couldn’t find any results for your search.");
            return;
          }
          const text = await res.text();
          throw new Error(`${res.status} ${res.statusText}: ${text}`);
          const data: SearchResponse = await res.json();
          setItems(data.items);
          setTotalCount(data.total_count);
        }
      } catch (err: any) {
        if (err.name === "AbortError") return;
        setItems([]);
        setTotalCount(0);
        setError(err.message ?? String(err));
      } finally {
        setLoading(false);
      }
    };
    run();
    return () => controller.abort();
  }, [q, sort, order, page, perPage, token]);

  const cappedTotal = Math.min(totalCount, MAX_RESULTS);
  const totalPages = Math.max(1, Math.ceil(cappedTotal / perPage));
  const safePage = clamp(1, page, totalPages);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [safePage, page]);

  const pageWindow = useMemo(() => {
    const span = 7;
    const half = Math.floor(span / 2);
    let start = clamp(1, page - half, Math.max(1, totalPages - span + 1));
    return Array.from({ length: Math.min(span, totalPages) }, (_, i) => start + i);
  }, [page, totalPages]);

  const handleType = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => setter(v), 500);
  };

  const onImmediateSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (typingTimer.current) window.clearTimeout(typingTimer.current);
    const form = e.target as HTMLFormElement;
    const input = form.querySelector<HTMLInputElement>("input[name=search]");
    if (input) setQuery(input.value);
    setPage(1);
  };

  const resetFilters = () => {
    setLanguage("");
    setSort("bestmatch");
    setOrder("desc");
    setPerPage(10);
    setPage(1);
  };

  return (
    <div className="ghs-root">
      <header className="ghs-header">
        <div className="ghs-title">
          <h1>GitHub Repository Search</h1>
        </div>
        <button className="ghs-token" onClick={() => setShowToken((s) => !s)}>
          {showToken ? "Hide" : "Set"} Token
        </button>
      </header>

      {showToken && (
        <section className="ghs-card">
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="ghp_..."
          />
          <button className="ghs-btn" onClick={() => setToken("")}>
            Clear
          </button>
        </section>
      )}

      <section className="ghs-card">
        <form className="ghs-controls" onSubmit={onImmediateSearch}>
          <div className="ghs-control">
            <label>Search</label>
            <input
              name="search"
              type="text"
              defaultValue={query}
              onChange={handleType(setQuery)}
              placeholder="e.g. react router"
            />
          </div>

          <div className="ghs-control">
            <label>Language</label>
            <input
              type="text"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. TypeScript"
            />
          </div>

          <div className="ghs-actions">
            <button className="ghs-btn" type="submit">Search</button>
            <button type="button" className="ghs-btn ghs-ghost" onClick={resetFilters}>
              Reset
            </button>
          </div>
        </form>
      </section>

      <section className="ghs-summary">
        {loading ? "Loading…" : error ? <span className="ghs-error">{error}</span> : (
          <span>
            Showing {items.length} of {formatNumber(cappedTotal)} results
          </span>
        )}
      </section>

       <Grid 
          container
          spacing={2}
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
          }}    
        >
        {items.map((repo) => (
          <Grid spacing={2} sx={{ mt: 1 }}>            
            <Card
              variant="outlined"
              sx={{
                borderRadius: 3,
                overflow: "hidden",
                bgcolor: "background.paper",
                borderColor: "divider",
                transition: "transform .15s ease, box-shadow .15s ease",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: 6,
                },
                // subtle top gradient accent
                "&::before": {
                  content: '""',
                  display: "block",
                  height: 4,
                  background:
                    "linear-gradient(90deg, rgba(35,134,54,.9), rgba(35,134,54,.3))",
                },
              }}
            >
              <CardActionArea
                href={repo.html_url}
                target="_blank"
                rel="noreferrer"
                sx={{
                  alignItems: "stretch",
                  textAlign: "left",
                }}
              >
                <CardHeader
                  avatar={
                    <Avatar
                      alt={repo.owner.login}
                      src={repo.owner.avatar_url}
                      sx={{ width: 40, height: 40 }}
                    />
                  }
                  title={
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {repo.full_name}
                    </Typography>
                  }
                  subheader={
                    <Stack direction="row" spacing={1} alignItems="center">
                      {repo.language && (
                        <Chip
                          size="small"
                          label={repo.language}
                          sx={{
                            bgcolor: "action.selected",
                            color: "text.primary",
                            borderRadius: 1,
                            height: 22,
                          }}
                        />
                      )}
                      <Typography variant="caption" color="text.secondary">
                        Updated {formatDateTime(repo.updated_at)}
                      </Typography>
                    </Stack>
                  }
                  sx={{ pb: 0.5, pt: 1 }}
                />

                <CardContent sx={{ pt: 1.5 }}>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      minHeight: 40,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {repo.description ?? "No description."}
                  </Typography>

                  <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                    sx={{ mt: 1.5, color: "text.secondary" }}
                  >
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <StarIcon fontSize="small" />
                      <Typography variant="body2">
                        {formatNumber(repo.stargazers_count)}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <CallSplitIcon fontSize="small" />
                      <Typography variant="body2">
                        {formatNumber(repo.forks_count)}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <UpdateIcon fontSize="small" />
                      <Typography variant="body2">
                        {formatDateTime(repo.updated_at)}
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </CardActionArea>

              <CardActions sx={{ px: 2, pb: 2, pt: 0.5, justifyContent: "space-between" }}>
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    href={repo.html_url}
                    target="_blank"
                    endIcon={<OpenInNewIcon />}
                  >
                    Open
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    href={repo.owner.html_url}
                    target="_blank"
                  >
                    @{repo.owner.login}
                  </Button>
                </Stack>

                <Tooltip title="Open issues">
                  <Box
                    sx={{
                      fontSize: 12,
                      color: "text.secondary",
                      px: 1,
                      py: 0.25,
                      borderRadius: 1,
                      border: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    {repo.open_issues_count} issues
                  </Box>
                </Tooltip>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Pagination page={page} setPage={setPage} totalPages={totalPages} windowPages={pageWindow} />
    </div>
  );
}
