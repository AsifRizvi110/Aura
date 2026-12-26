import {MarketLinks} from '../components/MarketLinks'
import {Locale} from '../i18n/locale'
import {guides} from '../data/guides'
import React, { useMemo, useState } from 'react';
import { PageId } from '../types';
import { BLOG_CATEGORIES, BLOG_POSTS, BlogPost } from '../data/blogData';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Clock,
  Send
} from 'lucide-react';

interface BlogPageProps {
  onNavigate: (page: PageId) => void;
  onOpenQuoteModal: (preselectedProduct?: string) => void;
}

const formatDate = (iso: string,locale:string) =>
  new Date(iso).toLocaleDateString(locale, {
    timeZone:'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

const PostMeta: React.FC<{ post: BlogPost }> = ({ post }) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-500 font-mono uppercase tracking-wider">
    <span className="flex items-center gap-1.5">
      <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
      {formatDate(post.date,React.useContext(Locale))}
    </span>
    <span className="flex items-center gap-1.5">
      <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
      {post.readTime}
    </span>
  </div>
);

export const BlogPage: React.FC<BlogPageProps> = ({ onNavigate, onOpenQuoteModal }) => {


  const topic=new URLSearchParams(location.search).get('topic') || 'All';
  const [activeCategory, setActiveCategory] = useState(BLOG_CATEGORIES.includes(topic)?topic:'All');
  const slug=location.pathname.split('/')[2];
  const activePost = BLOG_POSTS.find(p=>p.id===slug);
  const isLeather = activePost ? activePost.category==='Leather' : activeCategory==='Leather';
  const requestQuote=()=>onOpenQuoteModal(isLeather ? 'Custom leather project' : undefined);
  const filteredPosts = useMemo(()=>BLOG_POSTS.filter(p=>
    activeCategory==='All' || (activeCategory==='Caps' ? p.category!=='Leather' : p.category===activeCategory)
  ),[activeCategory]);
  const [featured,...rest]=filteredPosts;
  function filter(category:string){
    setActiveCategory(category);
    history.replaceState(null,'',category==='All'?'/blog/':'/blog/?topic='+encodeURIComponent(category));
  }
  const articleLink=(id:string)=>'/blog/'+id+'/'+(activeCategory==='All'?'':'?topic='+encodeURIComponent(activeCategory));
  const guide=guides[slug]
  if(guide) return <article className="max-w-4xl mx-auto px-6 pt-36 pb-20 text-zinc-200">
    <a href="/">Home</a> / <a href="/blog/">Blog</a>
    <h1 className="font-heading text-4xl font-bold my-8">{guide.title}</h1>
    {guide.body.map(([title,body])=><section key={title} className="my-8"><h2 className="text-xl font-bold mb-2">{title}</h2><p>{body}</p></section>)}
    <nav className="flex flex-wrap gap-5 mb-8 text-[#e4c36b]"><a href="/products/">Custom Caps</a><a href="/leather/">Leather collection</a><a href="/shipping-export/">Shipping and export</a></nav>
    <button className="sleek-btn-primary px-6 py-3" onClick={()=>onOpenQuoteModal(slug==='wholesale-leather-europe'?'Custom leather project':undefined)}>Request a quote</button>
  </article>
  if (activePost) {
    const related = BLOG_POSTS.filter((p) => p.id !== activePost.id && (p.category==="Leather")===isLeather).slice(0, 2);

    return (
      <div id="blog-post-root" className="pb-16">


        <section className="relative pt-28 sm:pt-36 pb-10 bg-sleek-grid border-b border-white/10">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
            <a
              href={activeCategory==="All"?"/blog/":"/blog/?topic="+encodeURIComponent(activeCategory)}
              className="text-xs font-bold uppercase tracking-widest text-[#D4AF37] hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Articles</span>
            </a>

            <span className="inline-block px-3 py-1 border border-[#D4AF37]/30 text-[#D4AF37] text-[10px] uppercase tracking-[0.25em] font-semibold rounded-sm bg-[#0F0F0F]">
              {activePost.category}
            </span>

            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold text-white leading-[1.05] tracking-tight uppercase">
              {activePost.title}
            </h1>

            <PostMeta post={activePost} />
          </div>
        </section>

        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-8">
          {activePost.image && <img className="w-full h-72 sm:h-96 object-contain rounded bg-[#101010]" src={activePost.image} alt={activePost.title}/>}
          <p className="text-base sm:text-lg text-zinc-300 leading-relaxed border-s-2 border-[#D4AF37] ps-4">
            {activePost.excerpt}
          </p>

          {activePost.sections.map((section) => (
            <div key={section.heading} className="space-y-3">
              <h2 className="font-heading text-lg sm:text-xl font-bold text-white uppercase tracking-wider">
                {section.heading}
              </h2>
              {section.paragraphs.map((para, i) => (
                <p key={i} className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                  {para}
                </p>
              ))}
            </div>
          ))}

          {/* Quote CTA */}
          <div className="p-6 rounded-sm bg-[#0F0F0F] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left">
            <div>
              <h3 className="font-heading font-bold text-white text-base uppercase tracking-tight">
                {isLeather?'Planning a leather collection?':'Planning a cap collection?'}
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                Send your design and quantity to our team in Karachi.
              </p>
            </div>
            <button
              onClick={requestQuote}
              className="sleek-btn-primary px-7 py-3 rounded-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Get a Quote</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </article>

        {/* Related posts */}
        {related.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 space-y-5">
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-white uppercase tracking-tight">
              Keep Reading
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {related.map((post) => (
                <a
                  key={post.id}
                  href={articleLink(post.id)}
                  className="sleek-card block p-6 rounded-sm text-left space-y-3 group cursor-pointer"
                >
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">
                    {post.category}
                  </span>
                  <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider group-hover:text-[#D4AF37] transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">{post.excerpt}</p>
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  /* ======================================================================= */
  /* BLOG LIST VIEW                                                          */
  /* ======================================================================= */
  return (
    <div id="blog-page-root" className="space-y-14 sm:space-y-20 pb-16">


      {/* Header */}
      <section className="relative pt-28 sm:pt-36 pb-12 overflow-hidden bg-sleek-grid border-b border-white/10">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] sm:w-[800px] h-[400px] bg-gradient-to-b from-[#D4AF37]/10 via-transparent to-transparent blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 border border-[#D4AF37]/30 text-[#D4AF37] text-[10px] uppercase tracking-[0.3em] font-semibold w-fit rounded-sm bg-[#0F0F0F]">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Blog</span>
          </div>

          <h1 className="font-heading text-4xl sm:text-6xl font-extrabold text-white leading-[0.95] tracking-tighter uppercase">
            Caps & Leather
            <br />
            <span className="text-[#D4AF37]">Buyer Guides</span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
            Compare materials, check samples and plan your next bulk order.
          </p>
          <MarketLinks/>
        </div>
      </section>

      {/* Category filter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="flex items-center gap-2 flex-wrap pb-2">
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              aria-pressed={activeCategory===cat}
              onClick={() => filter(cat)}
              className={`px-4 py-2 rounded-sm text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#D4AF37] text-black shadow-md'
                  : 'bg-[#0F0F0F] text-zinc-400 hover:text-white border border-white/10 hover:border-white/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Posts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {!featured && (
          <div className="p-10 rounded-sm bg-[#0F0F0F] border border-white/10 text-center text-sm text-zinc-400">
            No articles in this category yet. Choose another category above.
          </div>
        )}

        {/* Featured post */}
        {featured && (
          <a
            href={articleLink(featured.id)}
            className="w-full text-left sleek-card rounded-sm p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center group cursor-pointer"
          >
            <div className="lg:col-span-8 space-y-4">
              <span className="inline-block px-3 py-1 border border-[#D4AF37]/30 text-[#D4AF37] text-[10px] uppercase tracking-[0.25em] font-semibold rounded-sm bg-[#0A0A0A]">
                {featured.category}
              </span>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-white uppercase tracking-tight leading-tight group-hover:text-[#D4AF37] transition-colors">
                {featured.title}
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">{featured.excerpt}</p>
              <PostMeta post={featured} />
            </div>

            <div className="lg:col-span-4 flex flex-col items-start gap-4">
              {featured.image && <img src={featured.image} alt="" className="w-full aspect-[4/3] rounded object-cover"/>}
              <span className="sleek-btn-primary px-6 py-3 rounded-sm inline-flex items-center gap-2 font-bold text-xs uppercase tracking-wider">
                <span>Read Article</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </a>
        )}

        {/* Remaining posts */}
        {rest.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rest.map((post) => (
              <a
                key={post.id}
                href={articleLink(post.id)}
                className="sleek-card p-6 rounded-sm text-left flex flex-col justify-between space-y-5 group cursor-pointer"
              >
                <div className="space-y-3">
                  {post.image && <img loading="lazy" src={post.image} alt="" className="w-full aspect-[4/3] rounded object-cover"/>}
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">
                    {post.category}
                  </span>
                  <h3 className="font-heading text-base font-bold text-white uppercase tracking-wider leading-snug group-hover:text-[#D4AF37] transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">{post.excerpt}</p>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                  <PostMeta post={post} />
                  <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-[#D4AF37] transition-colors shrink-0" />
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Bottom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-10 rounded-sm bg-[#0F0F0F] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
          <div>
            <h3 className="font-heading font-bold text-white text-lg uppercase tracking-tight">
              Have a question about your order?
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              Send your design and quantity to our team in Karachi.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onNavigate('contact')}
              className="sleek-btn-outline px-6 py-3 rounded-sm cursor-pointer font-bold text-xs uppercase tracking-wider"
            >
              Contact Us
            </button>
            <button
              onClick={requestQuote}
              className="sleek-btn-primary px-6 py-3 rounded-sm flex items-center gap-2 cursor-pointer font-bold text-xs uppercase tracking-wider"
            >
              <span>Get a Quote</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};