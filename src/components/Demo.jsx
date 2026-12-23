import { useState } from 'react';

import { useLazyGetSummaryQuery } from '../services/article';

const loadHistory = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('articles'));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const saveHistory = (articles) => {
  try {
    localStorage.setItem('articles', JSON.stringify(articles));
  } catch {
    // storage can be full or blocked; the app works without it
  }
};

const Demo = () => {
  const [article, setArticle] = useState({ url: '', summary: '' });
  const [allArticles, setAllArticles] = useState(loadHistory);
  const [copied, setCopied] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [getSummary, { isFetching }] = useLazyGetSummaryQuery();

  const updateHistory = (articles) => {
    setAllArticles(articles);
    saveHistory(articles);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isFetching) return;

    const url = article.url.trim();
    setErrorMessage('');
    setArticle({ url, summary: '' });

    const { data, error } = await getSummary({ articleUrl: url });

    if (data?.summary) {
      const newArticle = { url, summary: data.summary };
      setArticle(newArticle);
      updateHistory([newArticle, ...allArticles.filter((a) => a.url !== url)].slice(0, 20));
    } else {
      setErrorMessage(error?.data?.error || 'The server did not respond. Please try again.');
    }
  };

  const handleSelect = (item) => {
    setErrorMessage('');
    setArticle(item);
  };

  const handleCopy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(''), 3000);
    } catch {
      setCopied('');
    }
  };

  return (
    <section className='desk'>
      <div>
        <form className='url_form' onSubmit={handleSubmit}>
          <input
            type='url'
            aria-label='Article URL'
            placeholder='Paste an article URL'
            value={article.url}
            onChange={(e) => setArticle({ url: e.target.value, summary: '' })}
            required
            className='url_input'
          />
          <button type='submit' className='btn' disabled={isFetching}>
            Summarize
          </button>
        </form>

        <div className='history'>
          {allArticles.map((item) => (
            <div key={item.url} className={`history_row ${item.url === article.url ? 'active' : ''}`}>
              <button type='button' className='history_link' title={item.url} onClick={() => handleSelect(item)}>
                {item.url.replace(/^https?:\/\/(www\.)?/, '')}
              </button>
              <button type='button' className='icon_btn' onClick={() => handleCopy(item.url, item.url)}>
                {copied === item.url ? 'Copied' : 'Copy'}
              </button>
              <button
                type='button'
                className='icon_btn'
                aria-label='Remove from history'
                onClick={() => updateHistory(allArticles.filter((a) => a.url !== item.url))}
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      </div>

      <article className='sheet' aria-live='polite'>
        <div className='sheet_head'>
          <h2 className='sheet_title'>Summary</h2>
          {article.summary && !isFetching && (
            <button type='button' className='btn' onClick={() => handleCopy(article.summary, 'summary')}>
              {copied === 'summary' ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>
        {isFetching ? (
          <div className='skeleton' role='status' aria-label='Loading'>
            {[100, 96, 88, 98, 60].map((w) => <span key={w} style={{ width: `${w}%` }} />)}
          </div>
        ) : errorMessage ? (
          <p role='alert' className='error'>{errorMessage}</p>
        ) : article.summary ? (
          <p className='summary'>{article.summary}</p>
        ) : (
          <p className='empty'>Your summary will appear here.</p>
        )}
      </article>
    </section>
  );
};

export default Demo;
