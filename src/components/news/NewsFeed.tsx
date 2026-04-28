import { useState } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Chip, Divider,
  Button, Collapse, Avatar, Paper,
} from '@mui/material';
import ArticleIcon from '@mui/icons-material/Article';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useApp } from '../../context/AppContext';
import type { NewsArticle } from '../../types';
import { formatDistanceToNow } from 'date-fns';

const RELEVANCE_COLORS = { high: '#EF5350', medium: '#FFA726', low: '#66BB6A' };

function NewsCard({ article }: { article: NewsArticle }) {
  const { dispatch } = useApp();
  const [expanded, setExpanded] = useState(false);

  const handleExpand = () => {
    setExpanded(e => !e);
    if (!article.read) {
      dispatch({ type: 'MARK_NEWS_READ', payload: article.id });
    }
  };

  return (
    <Card sx={{
      border: article.read ? undefined : `1px solid ${RELEVANCE_COLORS[article.relevance]}33`,
      background: article.read ? undefined : `${RELEVANCE_COLORS[article.relevance]}06`,
      transition: 'all 0.2s ease',
    }}>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', gap: 0.75, mb: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              {!article.read && (
                <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: RELEVANCE_COLORS[article.relevance], flexShrink: 0, mt: 0.3 }} />
              )}
              <Chip
                label={article.relevance.toUpperCase()}
                size="small"
                sx={{
                  fontSize: '0.6rem', fontWeight: 700, height: 16,
                  background: `${RELEVANCE_COLORS[article.relevance]}20`,
                  color: RELEVANCE_COLORS[article.relevance],
                }}
              />
              <Typography variant="caption" color="text.secondary">{article.source}</Typography>
              <Typography variant="caption" color="text.secondary">·</Typography>
              <Typography variant="caption" color="text.secondary">
                {formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true })}
              </Typography>
              <Chip label={article.region} size="small" variant="outlined" sx={{ fontSize: '0.6rem', height: 16 }} />
            </Box>

            <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ lineHeight: 1.4 }}>
              {article.title}
            </Typography>

            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5 }}>
              {article.excerpt}
            </Typography>

            <Box sx={{ display: 'flex', gap: 0.5, mt: 1, flexWrap: 'wrap' }}>
              {article.tags.map(tag => (
                <Chip key={tag} label={tag} size="small" variant="outlined"
                  sx={{ fontSize: '0.58rem', height: 16, borderColor: 'rgba(41,182,246,0.25)', color: 'text.secondary' }} />
              ))}
            </Box>
          </Box>
        </Box>

        <Divider sx={{ my: 1.5, opacity: 0.3 }} />

        {/* C3 Summary */}
        <Box>
          <Button
            startIcon={<AutoAwesomeIcon sx={{ fontSize: 14 }} />}
            endIcon={expanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            onClick={handleExpand}
            size="small"
            sx={{ fontSize: '0.72rem', fontWeight: 600, color: '#29B6F6', mb: expanded ? 1 : 0 }}
          >
            C3 Assistant Intelligence Analysis
          </Button>

          <Collapse in={expanded}>
            <Paper sx={{
              p: 1.5,
              background: 'rgba(13,43,69,0.6)',
              border: '1px solid rgba(41,182,246,0.2)',
            }}>
              <Box sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
                <Avatar sx={{ width: 20, height: 20, background: 'linear-gradient(135deg, #1565C0, #0097A7)' }}>
                  <AutoAwesomeIcon sx={{ fontSize: 12 }} />
                </Avatar>
                <Typography variant="caption" fontWeight={700} color="primary">C3 Assistant Analysis</Typography>
              </Box>
              <Typography variant="caption" sx={{ lineHeight: 1.7, display: 'block' }}>
                {article.c3Summary}
              </Typography>

              {article.relatedScenarios.length > 0 && (
                <Box sx={{ mt: 1, display: 'flex', gap: 0.5, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Related scenarios:</Typography>
                  {article.relatedScenarios.map(s => (
                    <Chip key={s} label={s.replace('scenario_', '').replace(/_/g, ' ')} size="small"
                      sx={{ fontSize: '0.58rem', height: 16, background: 'rgba(41,182,246,0.15)', color: '#29B6F6' }} />
                  ))}
                </Box>
              )}
            </Paper>
          </Collapse>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function NewsFeed() {
  const { state } = useApp();
  const { newsArticles } = state;
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const filtered = newsArticles.filter(a => filter === 'all' || a.relevance === filter);
  const unread = newsArticles.filter(a => !a.read).length;

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
          <ArticleIcon color="primary" />
          <Typography variant="h5" fontWeight={700}>Maritime Intelligence Feed</Typography>
          {unread > 0 && (
            <Chip label={`${unread} unread`} color="error" size="small" sx={{ fontWeight: 700 }} />
          )}
        </Box>
        <Typography variant="body2" color="text.secondary">
          Open-source maritime intelligence. Each article is automatically analysed by C3 Assistant for threat relevance and operational implications.
        </Typography>
      </Box>

      {/* Filter */}
      <Box sx={{ display: 'flex', gap: 1, mb: 2.5, flexWrap: 'wrap' }}>
        {(['all', 'high', 'medium', 'low'] as const).map(level => (
          <Chip
            key={level}
            label={`${level === 'all' ? 'All Articles' : level.toUpperCase()} (${level === 'all' ? newsArticles.length : newsArticles.filter(a => a.relevance === level).length})`}
            onClick={() => setFilter(level)}
            variant={filter === level ? 'filled' : 'outlined'}
            size="small"
            sx={{
              fontWeight: 600, fontSize: '0.72rem',
              color: level !== 'all' ? RELEVANCE_COLORS[level] : undefined,
              borderColor: level !== 'all' ? RELEVANCE_COLORS[level] : undefined,
              background: filter === level && level !== 'all' ? `${RELEVANCE_COLORS[level]}20` : undefined,
            }}
          />
        ))}
      </Box>

      <Grid container spacing={2}>
        <Grid item xs={12} lg={8}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {filtered.map(article => (
              <NewsCard key={article.id} article={article} />
            ))}
          </Box>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Box sx={{ position: 'sticky', top: 80 }}>
            <Card sx={{ mb: 2 }} data-tour-id="news-c3-summary">
              <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <AutoAwesomeIcon sx={{ color: '#29B6F6', fontSize: 18 }} />
                  <Typography variant="subtitle2" fontWeight={700}>C3 Assistant Intelligence Summary</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.7, display: 'block' }}>
                  Based on analysis of {newsArticles.length} recent intelligence reports, C3 Assistant has identified the following key trends:
                </Typography>
                <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {[
                    { icon: '📡', text: 'AIS manipulation increasing 34% in Red Sea corridor', color: '#EF5350' },
                    { icon: '🛢️', text: 'Iranian shadow fleet operations intensifying, new OFAC designations', color: '#FFA726' },
                    { icon: '⛵', text: 'Small vessel piracy escalating in Gulf of Guinea', color: '#FFA726' },
                    { icon: '💣', text: 'Houthi drone boat threat — new small vessel tactic', color: '#EF5350' },
                  ].map((item, i) => (
                    <Box key={i} sx={{ display: 'flex', gap: 1, p: 1, borderRadius: 1, background: `${item.color}10`, border: `1px solid ${item.color}25` }}>
                      <Typography fontSize="0.85rem">{item.icon}</Typography>
                      <Typography variant="caption" sx={{ lineHeight: 1.5 }}>{item.text}</Typography>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: 2 }}>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>Monitored Regions</Typography>
                {[
                  { region: 'Red Sea / Gulf of Aden', articles: 2, risk: '#EF5350' },
                  { region: 'Gulf of Guinea', articles: 2, risk: '#FFA726' },
                  { region: 'Strait of Malacca', articles: 1, risk: '#FFA726' },
                  { region: 'Southeast Asia', articles: 1, risk: '#66BB6A' },
                ].map(r => (
                  <Box key={r.region} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                      <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: r.risk }} />
                      <Typography variant="caption">{r.region}</Typography>
                    </Box>
                    <Chip label={`${r.articles} reports`} size="small" sx={{ fontSize: '0.6rem', height: 16 }} />
                  </Box>
                ))}
              </CardContent>
            </Card>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}
