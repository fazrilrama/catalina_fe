import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBars, faFire, faSignOutAlt, faListAlt, faDesktop, faSortDown } from '@fortawesome/free-solid-svg-icons'
import { faUser } from '@fortawesome/free-regular-svg-icons'
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton'
import { Collapse } from 'react-bootstrap'

export default function LayoutSidebar(props) {
	const router = useRouter()
	const [width, setWidth] = useState(null)
	const [outsideSidebar, setOutsideSidebar] = useState(null)
	const [showMenu, setShowMenu] = useState(false)
	const [dropdownMenu, setDropdownMenu] = useState(null)
	const sidebarRef = useRef()

	const setSidebar = e => {
		e.preventDefault()

		if (document.body.classList.contains('sidebar-gone')) {
			document.body.classList.add('sidebar-show')
			document.body.classList.remove('sidebar-gone')
		} else {
			document.body.classList.add('sidebar-gone')
			document.body.classList.remove('sidebar-show')
		}
	}

	useEffect(() => {
		const handleWindowResize = () => setWidth(window.innerWidth)
		handleWindowResize()
		document.body.classList.add('sidebar-show')
		window.addEventListener("resize", handleWindowResize)

		if (width > 1024) {
			if (document.body.classList.contains('sidebar-gone')) {
				document.body.classList.add('sidebar-show')
				document.body.classList.remove('sidebar-gone')
			}
		} else {
			if (document.body.classList.contains('sidebar-show')) {
				document.body.classList.add('sidebar-gone')
				document.body.classList.remove('sidebar-show')
			}
		}

		return () => window.removeEventListener("resize", handleWindowResize)
	}, [width])

	const handleOutsideSidebar = e => {
		setOutsideSidebar(null)
		if (!sidebarRef.current.contains(e.target)) {
			setOutsideSidebar(true)
		} else {
			setOutsideSidebar(false)
		}
	}

	useEffect(() => {
		document.addEventListener('mousedown', handleOutsideSidebar);

		if (outsideSidebar && document.body.classList.contains('sidebar-show') && width <= 1024) {
			document.body.classList.add('sidebar-gone')
			document.body.classList.remove('sidebar-show')
		}

		return () => document.removeEventListener('mousedown', handleOutsideSidebar);
	}, [outsideSidebar, width]);

	useEffect(() => {
		const routerParts = router.asPath.split('/')

		if (routerParts.length > 2) {
			setDropdownMenu(decodeURI(routerParts[2]))
		}

		return () => setDropdownMenu(null)
	}, [props])

	const handleAppsMenu = () => {
		if (props.apps) {
			const apps = props.apps

			return (
				Object.keys(apps).map(categoryRaw => {
					const category = categoryRaw.toLowerCase()
					const routerParts = router.asPath.split('/')

					return (
						<li key={category} className={`dropdown${decodeURI(routerParts[2]) === category ? ' active' : ''}`}>
							<a style={{ cursor: "pointer" }} className="nav-link has-dropdown" onClick={e => { e.preventDefault(); setDropdownMenu(prevState => (prevState === category ? null : category)) }}><i><FontAwesomeIcon icon={faListAlt} size="1x" /></i>
								<span>{decodeURI(categoryRaw)}</span>
								<FontAwesomeIcon icon={faSortDown} />
							</a>
							<Collapse in={dropdownMenu === category}>
								<ul>
									<li className={(document.body.classList.contains('sidebar-mini') ? "d-block" : "d-none") + " border-bottom"}><a href="#" className="pt-2 nav-link bg-primary text-white"><h5>{decodeURI(categoryRaw)}</h5></a></li>
									{Object.keys(apps[categoryRaw]).map(id => {
										const app = encodeURI(apps[categoryRaw][id].name.toLowerCase())

										return (
											<li key={`${category}-${id}`} className={routerParts[3] === app ? 'active' : ''}>
												<Link href="/app/[category]/[app]" as={`/app/${category}/${app}`}>
													<a className="nav-link">{apps[categoryRaw][id].name}</a>
												</Link>
											</li>
										)
									})}
								</ul>
							</Collapse>
						</li>
					)
				})
			)
		}
	}

	return (
		<>
			<div className="navbar-bg"></div>
			<nav className="navbar navbar-expand-lg main-navbar">
				<form className="form-inline mr-auto">
					<ul className="navbar-nav mr-3">
						<li><a className="nav-link nav-link-lg" onClick={setSidebar}><FontAwesomeIcon icon={faBars} size="lg" style={{ cursor: "pointer" }} /></a></li>
					</ul>
				</form>
				<ul className="navbar-nav navbar-right">
					{props.loading &&
						<SkeletonTheme color="#EBEBEB" highlightColor="#E3E3E3">
							<Skeleton height={30} width={200} className="d-sm-none d-lg-inline-block" />
						</SkeletonTheme>
					}
					{!props.loading &&
						<li className={`dropdown${showMenu ? ' show' : ''}`}>
							<a href="#" className="nav-link dropdown-toggle nav-link-lg nav-link-user" onClick={() => setShowMenu(prevState => !prevState)}>
								<img alt="image" src={`/img/avatar/avatar-1.png`} className="rounded-circle mr-1" />
								<div className="d-sm-none d-lg-inline-block">Hi, {props.name}</div></a>
							<div className={`mt-2 dropdown-menu dropdown-menu-right${showMenu ? ' show' : ''}`}>
								{props.authLevel === 1 &&
									<a href="/admin" className="dropdown-item has-icon">
										<FontAwesomeIcon icon={faUser} /> Admin
              					</a>
								}
								<div className="dropdown-divider"></div>
								<a className="dropdown-item has-icon text-danger" onClick={() => {
									window.localStorage.removeItem("accessToken")
									router.replace('/login')
								}}>
									<FontAwesomeIcon icon={faSignOutAlt} /> Logout
              				</a>
							</div>
						</li>
					}
				</ul>
			</nav>
			<div className="main-sidebar sidebar-style-2 overflow-auto" ref={sidebarRef}>
				<aside id="sidebar-wrapper">
					<div className="sidebar-brand">
						<Link href="/">
							<a>CATALINA</a>
						</Link>
					</div>
					<div className="sidebar-brand sidebar-brand-sm">
						<Link href="/">
							<a>BGR</a>
						</Link>
					</div>
					{props.loading &&
						<SkeletonTheme color="#EBEBEB" highlightColor="#E3E3E3">
							<ul className="sidebar-menu">
								<li className="menu-header">
									<Skeleton count={6} height={30} width="100%" className="d-sm-none d-lg-inline-block mt-4" />
								</li>
							</ul>
						</SkeletonTheme>
					}
					{!props.loading &&
						<ul className="sidebar-menu">
							<li className="menu-header">Dashboard</li>
							<li className={router.pathname === "/" ? 'active' : ''}>
								<Link href="/">
									<a className="nav-link">
										<i><FontAwesomeIcon icon={faFire} size="1x" /></i>
										<span>Dashboard</span>
									</a>
								</Link>
							</li>
							<li className="menu-header">Applications</li>
							<li className={router.pathname === "/apps" ? 'active' : ''}>
								<Link href="/apps">
									<a className="nav-link">
										<i><FontAwesomeIcon icon={faDesktop} size="1x" /></i>
										<span>Applications</span>
									</a>
								</Link>
							</li>
							{handleAppsMenu()}
							{props.authLevel === 1 &&
								<>
									<li className="menu-header">Admin</li>
									<li className={router.pathname === "/admin" ? 'active' : ''}>
										<Link href="/admin">
											<a className="nav-link">
												<i><FontAwesomeIcon icon={faUser} size="1x" /></i>
												<span>Manajemen Admin</span>
											</a>
										</Link>
									</li>
								</>
							}
						</ul>
					}
				</aside>
			</div>
		</>
	)
}
