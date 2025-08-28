import 'bootstrap/dist/css/bootstrap.min.css'
import '../public/css/style.css'
import '../public/css/components.css'

import Router from 'next/router'
import NProgress from 'nprogress' //nprogress module
import '../css/nprogress.css' //styles of nprogress

import { config } from '@fortawesome/fontawesome-svg-core'
import '@fortawesome/fontawesome-svg-core/styles.css' // Import the CSS
config.autoAddCss = false // Tell Font Awesome to skip adding the CSS automatically since it's being imported above

//Binding events. 
Router.events.on('routeChangeStart', () => NProgress.start())
Router.events.on('routeChangeComplete', () => NProgress.done())
Router.events.on('routeChangeError', () => NProgress.done())

export default function MyApp({ Component, pageProps }) {
	return <Component {...pageProps} />
}
