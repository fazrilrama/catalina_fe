import React, { useState, useEffect } from 'react'
import Wrapper from './wrapper'
import LayoutSidebar from './layoutsidebar'
import { useRouter } from 'next/router'
import axios from 'axios'
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton'

export default function Dashboard(props) {
	const router = useRouter()
	const [loading, setLoading] = useState(true)
	const [name, setName] = useState('Admin')
	const [authLevel, setAuthLevel] = useState(2)
	const [apps, setApps] = useState(null)

	const getAppsInfo = accessToken => {
		axios({
			method: "GET",
			headers: {
				"x-api-key": process.env.xApiKey,
				Authorization: `Bearer ${accessToken}`
			},
			url: `${process.env.backendApiUrl}/apps`
		})
			.then(res => {
				setLoading(false)
				setApps(res.data.data.apps)

				if (['/', '/apps'].includes(router.pathname)) {
					props.getApps(res.data.data.apps)
				}
			})
			.catch(err => {
				if (err.response) {
					if (err.response.status == 401) {
						window.localStorage.removeItem('accessToken')
						router.replace('/login')
					}
				} else {
					console.log(err)
				}
			})
	}

	useEffect(() => {
		const accessToken = window.localStorage.getItem('accessToken')

		if (!!accessToken) {
			axios({
				method: "GET",
				headers: {
					"x-api-key": process.env.xApiKey,
					Authorization: `Bearer ${accessToken}`
				},
				url: `${process.env.backendApiUrl}/token_check`
			})
				.then(res => {
					if (res.data) {
						if (res.data.data !== 'success') {
							window.localStorage.removeItem('accessToken')
							router.replace('/login')
						} else {
							const tokenData = JSON.parse(atob(accessToken.split(".")[1]))
							setName(tokenData.name)
							setAuthLevel(parseInt(tokenData.auth_level))

							getAppsInfo(accessToken)
						}
					}
				})
				.catch(err => {
					if (err.response) {
						if (err.response.status == 401) {
							window.localStorage.removeItem('accessToken')
							router.replace('/login')
						}
					} else {
						console.log(err)
						window.localStorage.removeItem('accessToken')
						router.replace('/login')
					}
				})
		} else {
			router.replace('/login')
		}
	}, [props.title])

	return (
		<Wrapper title={loading ? 'Loading' : props.title}>
			<LayoutSidebar getApps={content => props.getApps(content)} name={name} apps={apps} loading={loading} authLevel={authLevel} />
			{loading &&
				<div className="main-content" style={{ minHeight: "88vh" }}>
					<SkeletonTheme color="#EBEBEB" highlightColor="#E3E3E3">
						<section className="section">
							<div className="section-header">
								<h1><Skeleton height={30} width={200} /></h1>
							</div>
							<div className="section-body">
								<Skeleton height={40} width="100%" count={5} className="my-4" />
							</div>
						</section>
					</SkeletonTheme>
				</div>
			}
			{!loading && props.children}
			<footer className="main-footer">
				<div className="footer-left">
					Copyright &copy; 2020 <div className="bullet"></div> <strong>Powered By <a href="https://bgrlogistics.id">BGR Access.</a></strong> All rights reserved.
        				</div>
				<div className="footer-right">
					Information Systems Division
				</div>
			</footer>
		</Wrapper>
	)
}
