// Entry for Vercel only. Other hosts use `npm start`.
process.env.NODE_ENV = 'production';
const { default: app } = await import('../dist-server/vercel.js');
export default app;
