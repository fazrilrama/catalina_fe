import Head from "next/head"
import React from "react"

export default function Wrapper(props) {
	return (
		<div className="main-wrapper main-wrapper-1">
			<Head>
				<meta charSet="UTF-8" />
				<meta content="width=device-width, initial-scale=1, maximum-scale=1, shrink-to-fit=no" name="viewport" />
				<title>{props.title} &mdash; CATALINA BGR</title>
				<link rel="icon" href="/img/bgr/favicon.png" />
			</Head>
			{props.children}			
		</div>
	)
}
