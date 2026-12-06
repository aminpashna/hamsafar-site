const section=document.getElementById('group-published');
try {
 const response=await fetch('/api/groups/published');
 if(response.ok) {
  const posts=await response.json();
  for(const post of posts) {
   const article=document.createElement('article');
   const title=document.createElement('h3'), note=document.createElement('p');
   title.textContent=[post.title,post.stop].filter(Boolean).join(' · ');
   note.textContent=post.note;
   article.append(title,note);
   if(post.photo) {
    const image=document.createElement('img');
    image.src=post.photo;
    image.alt='عکس تجربهٔ سفر';
    image.loading='lazy';
    image.style.maxWidth='100%';
    article.append(image);
   }
   section.append(article);
  }
  section.hidden=!posts.length;
 }
} catch {}
