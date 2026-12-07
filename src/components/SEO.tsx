import { useEffect } from 'react';

const BASE_DOMAIN = 'https://staysearch.in';
const DEFAULT_IMAGE = `${BASE_DOMAIN}/logostay.jpg`;

interface SEOProps {
  title: string;
  description: string;
  keywords: string;
  canonical?: string;
  robots?: string;
  ogType?: 'website' | 'article' | 'hotel' | 'place' | 'profile';
  ogImage?: string;
  schema?: Record<string, any> | Record<string, any>[];
}

export default function SEO({
  title,
  description,
  keywords,
  canonical,
  robots,
  ogType = 'website',
  ogImage,
  schema,
}: SEOProps) {
  useEffect(() => {
    // 1. Page Title
    document.title = title;

    // Helper to get or create a tag
    const getOrCreateMetaTag = (attributeValue: string, isProperty = false): HTMLMetaElement => {
      const selector = isProperty 
        ? `meta[property="${attributeValue}"]` 
        : `meta[name="${attributeValue}"]`;
      let element = document.querySelector(selector) as HTMLMetaElement;
      if (!element) {
        element = document.createElement('meta');
        if (isProperty) {
          element.setAttribute('property', attributeValue);
        } else {
          element.setAttribute('name', attributeValue);
        }
        document.head.appendChild(element);
      }
      return element;
    };

    // 2. Meta description
    const descMeta = getOrCreateMetaTag('description');
    descMeta.setAttribute('content', description);

    // 3. Meta keywords
    const keywordsMeta = getOrCreateMetaTag('keywords');
    keywordsMeta.setAttribute('content', keywords);

    // 4. Meta robots & Googlebot
    const robotsDirective = robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    const robotsMeta = getOrCreateMetaTag('robots');
    robotsMeta.setAttribute('content', robotsDirective);

    const googlebotMeta = getOrCreateMetaTag('googlebot');
    googlebotMeta.setAttribute('content', robotsDirective);

    // 5. Canonical Link (Normalized to https://staysearch.in)
    let currentUrl = canonical;
    if (!currentUrl) {
      const pathname = window.location.pathname.startsWith('/') ? window.location.pathname : `/${window.location.pathname}`;
      const search = window.location.search || '';
      currentUrl = `${BASE_DOMAIN}${pathname}${search}`;
    }
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', currentUrl);

    // 6. Absolute Image URL for Social Sharing
    let absoluteImage = DEFAULT_IMAGE;
    if (ogImage) {
      if (ogImage.startsWith('http://') || ogImage.startsWith('https://')) {
        absoluteImage = ogImage;
      } else {
        absoluteImage = `${BASE_DOMAIN}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`;
      }
    }

    // 7. Open Graph Tags
    const ogTitleMeta = getOrCreateMetaTag('og:title', true);
    ogTitleMeta.setAttribute('content', title);

    const ogDescMeta = getOrCreateMetaTag('og:description', true);
    ogDescMeta.setAttribute('content', description);

    const ogUrlMeta = getOrCreateMetaTag('og:url', true);
    ogUrlMeta.setAttribute('content', currentUrl);

    const ogTypeMeta = getOrCreateMetaTag('og:type', true);
    ogTypeMeta.setAttribute('content', ogType);

    const ogImageMeta = getOrCreateMetaTag('og:image', true);
    ogImageMeta.setAttribute('content', absoluteImage);

    const ogSiteNameMeta = getOrCreateMetaTag('og:site_name', true);
    ogSiteNameMeta.setAttribute('content', 'StaySearch');

    const ogLocaleMeta = getOrCreateMetaTag('og:locale', true);
    ogLocaleMeta.setAttribute('content', 'en_IN');

    // 8. Twitter Card Tags
    const twitterCardMeta = getOrCreateMetaTag('twitter:card');
    twitterCardMeta.setAttribute('content', 'summary_large_image');

    const twitterSiteMeta = getOrCreateMetaTag('twitter:site');
    twitterSiteMeta.setAttribute('content', '@StaySearch');

    const twitterTitleMeta = getOrCreateMetaTag('twitter:title');
    twitterTitleMeta.setAttribute('content', title);

    const twitterDescMeta = getOrCreateMetaTag('twitter:description');
    twitterDescMeta.setAttribute('content', description);

    const twitterImageMeta = getOrCreateMetaTag('twitter:image');
    twitterImageMeta.setAttribute('content', absoluteImage);

    const twitterUrlMeta = getOrCreateMetaTag('twitter:url');
    twitterUrlMeta.setAttribute('content', currentUrl);

    // 9. Structured Schema Data (JSON-LD)
    const schemaScriptId = 'staysearch-dynamic-schema';
    let schemaScript = document.getElementById(schemaScriptId) as HTMLScriptElement | null;
    if (schema) {
      if (!schemaScript) {
        schemaScript = document.createElement('script');
        schemaScript.id = schemaScriptId;
        schemaScript.type = 'application/ld+json';
        document.head.appendChild(schemaScript);
      }
      schemaScript.text = JSON.stringify(schema);
    } else if (schemaScript) {
      schemaScript.remove();
    }

    return () => {
      // Clean up dynamic schema on component unmount
      const script = document.getElementById(schemaScriptId);
      if (script) {
        script.remove();
      }
    };
  }, [title, description, keywords, canonical, robots, ogType, ogImage, JSON.stringify(schema)]);

  return null;
}
