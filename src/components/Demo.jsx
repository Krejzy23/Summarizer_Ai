import { useState } from 'react';

import { copy, linkIcon, loader, tick } from '../assets';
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
    <section className='mt-16 w-full max-w-xl'>
      {/* Search */}
      <div className='flex flex-col w-full gap-2'>
        <form className='relative flex justify-center items-center' onSubmit={handleSubmit}>
          <img src={linkIcon} alt='' className='absolute left-0 my-2 ml-3 w-5' />

          <input
            type='url'
            aria-label='Article URL'
            placeholder='Paste an article URL'
            value={article.url}
            onChange={(e) => setArticle({ url: e.target.value, summary: '' })}
            required
            className='url_input peer'
          />

          <button
            type='submit'
            aria-label='Summarize'
            disabled={isFetching}
            className='submit_btn peer-focus:border-gray-700 peer-focus:text-gray-700 disabled:opacity-40'
          >
            <span aria-hidden='true' className='text-lg'>&rarr;</span>
          </button>
        </form>

        {/* History */}
        <div className='flex flex-col gap-1 max-h-60 overflow-y-auto'>
          {allArticles.map((item) => (
            <div key={item.url} className='link_card hover:border-gray-400'>
              <button
                type='button'
                aria-label='Copy link'
                className='copy_btn shrink-0'
                onClick={() => handleCopy(item.url, item.url)}
              >
                <img src={copied === item.url ? tick : copy} alt='' className='w-[40%] h-[40%] object-contain' />
              </button>
              <button
                type='button'
                onClick={() => handleSelect(item)}
                className='flex-1 min-w-0 text-left font-satoshi text-blue-700 font-medium text-sm truncate'
              >
                {item.url}
              </button>
              <button
                type='button'
                aria-label='Remove from history'
                onClick={() => updateHistory(allArticles.filter((a) => a.url !== item.url))}
                className='px-1 text-gray-400 hover:text-red-600'
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Result */}
      <div className='my-10 flex justify-center items-center max-w-full'>
        {isFetching ? (
          <img src={loader} alt='Loading' className='w-20 h-20 object-contain' />
        ) : errorMessage ? (
          <p role='alert' className='font-inter font-bold text-black text-center'>
            Well, that wasn&apos;t supposed to happen....
            <br />
            <span className='font-satoshi font-normal text-gray-700'>{errorMessage}</span>
          </p>
        ) : (
          article.summary && (
            <div className='flex flex-col gap-3 w-full'>
              <div className='flex justify-between items-center'>
                <h2 className='font-satoshi font-bold text-gray-600 text-xl'>
                  Article <span className='blue_gradient'>Summary</span>
                </h2>
                <button type='button' className='black_btn' onClick={() => handleCopy(article.summary, 'summary')}>
                  {copied === 'summary' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className='summary_box'>
                <p className='whitespace-pre-line font-inter font-medium text-sm leading-6 text-gray-700'>
                  {article.summary}
                </p>
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
};

export default Demo;
