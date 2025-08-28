import React, { useState, useEffect } from 'react'
import Router from 'next/router'
import Dashboard from '../components/dashboard'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faRedo, faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons'
import axios from 'axios'
import { HorizontalBar } from 'react-chartjs-2'
import XLSX from 'xlsx'

export default function Index() {
	const [apps, setApps] = useState(null)
	const [logLogins, setLogLogins] = useState(null)
	const curdate = new Date()
	const [monthYear, setMonthYear] = useState(curdate.toLocaleString('default', { year: 'numeric', month: 'long' }))
	const [lastUpdate, setLastUpdate] = useState(null)
	const [refreshLoading, setRefreshLoading] = useState(false)

	useEffect(() => {
		getMonthlyLogLogin()
	}, [])

	const getMonthlyLogLogin = () => {
		axios({
			method: "GET",
			headers: {
				"content-type": "application/x-www-form-urlencoded",
				"x-api-key": process.env.xApiKey,
				Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
			},
			url: `${process.env.backendApiUrl}/monthlogins`
		})
			.then(res => {
				if (res.data.status === 200) {
					setLogLogins(res.data.data)
					setLastUpdate(`${new Date(parseInt(res.data.last_update) * 1000).toLocaleString("en-GB")} UTC+7`)
				}
			})
			.catch(error => {
				if (error.response) {
					if (error.response.status == 401) {
						window.localStorage.removeItem('accessToken')
						Router.replace('/login')
					}
					// console.log(error.response.data.msg);
					// console.log(error.response.status);
					// console.log(error.response.headers);
				} else if (error.request) {
					// The request was made but no response was received
					// console.log("Error Connecting to Backend")
				} else {
					// Something happened in setting up the request that triggered an Error
					// console.log(error.message)
				}
			})
	}

	const refreshLogLogin = () => {
		setRefreshLoading(true)
		axios({
			method: "GET",
			headers: {
				"x-api-key": process.env.xApiKey,
			},
			url: `${process.env.backendApiUrl}/daily_logins`
		})
			.then(res => {
				if (res.data.status === 201) {
					setRefreshLoading(false)
					getMonthlyLogLogin()
				}
			})
			.catch(error => {
				if (error.response) {
					if (error.response.status == 401) {
						window.localStorage.removeItem('accessToken')
						Router.replace('/login')
					}
					// console.log(error.response.data.msg);
					// console.log(error.response.status);
					// console.log(error.response.headers);
				} else if (error.request) {
					// The request was made but no response was received
					// console.log("Error Connecting to Backend")
				} else {
					// Something happened in setting up the request that triggered an Error
					// console.log(error.message)
				}
			})
	}

	const exportFile = () => {
		const currentDate = new Date()
		const monthYearDate = new Date(monthYear)
		const monthYearLastDate = new Date(monthYearDate.getFullYear(), monthYearDate.getMonth() + 1, monthYearDate.getDate() - 1)

		let exportData = [["No", "Nama Aplikasi", "Total Login", "Update Terakhir"]]

		logLogins[monthYear].forEach((ctx, i) => {
			exportData.push([i + 1, Object.keys(ctx)[0], Object.values(ctx)[0], currentDate > monthYearLastDate ? monthYearLastDate.toLocaleString("en-GB").slice(0, 10) : currentDate.toLocaleString("en-GB").slice(0, 10)])
		})

		exportData.push([])
		exportData.push([`Data diambil ${currentDate.toLocaleString("en-GB")} UTC+7`])

		const ws = XLSX.utils.aoa_to_sheet(exportData)
		const wb = XLSX.utils.book_new()
		XLSX.utils.book_append_sheet(wb, ws, `${monthYear}`)
		XLSX.writeFile(wb, `Log Login-${monthYear}-${currentDate.getTime()}.xlsx`)
	}

	return (
		<Dashboard title="Dashboard" getApps={appList => setApps(appList)}>
			<div className="main-content" style={{ minHeight: "88vh" }}>
				<section className="section">
					<div className="section-header">
						<h1>Dashboard</h1>
					</div>
					<div className="section-body">
						<div className="row">
							<div className="col-12">
								<div className="card card-primary">
									<div className="card-header">
										<h4>Jumlah Aplikasi</h4>
									</div>
									<div className="card-body">
										<div className="row justify-content-around">
											<div className="text-center text-muted col-lg-2 col-md-3 col-6 my-1">
												<h3>{apps ? Object.keys(apps).reduce((acc, nextKey) => acc + Object.keys(apps[nextKey]).length, 0) : 0}</h3>
												<h5>Total</h5>
											</div>
											{apps && Object.keys(apps).map(app => (
												<div key={app} className="text-center text-muted col-lg-2 col-md-3 col-6 my-1">
													<h3>{Object.keys(apps[app]).length}</h3>
													<h5>{app}</h5>
												</div>
											))}
										</div>
									</div>
								</div>
							</div>
							<div className="col-12">
								<div className="card card-primary">
									<div className="card-header">
										<h4>Log Login</h4>
										<div className="card-header-action">
											<div className="btn-group">
												<button className="btn btn-success" onClick={exportFile}>Export {monthYear}</button>
												<button className="btn btn-primary" onClick={refreshLogLogin}>
													{!refreshLoading && (<>Refresh <FontAwesomeIcon icon={faRedo} className="d-inline" /></>)}
													{refreshLoading &&
														<div className="d-flex justify-content-center">
															<div className="spinner-border" role="status">
																<span className="sr-only">Loading...</span>
															</div>
														</div>}
												</button>
											</div>
										</div>
									</div>
									<div className="card-body">
										<div className="row">
											<div className="col-12">
												{logLogins &&
													<div className="row justify-content-start mb-3">
														<div className="col-md-6 my-auto">Last Change: {lastUpdate}</div>
														<div className="col-md-6">
															<div className="row justify-content-md-end justify-content-center text-center">
																<div role="button" className="col-2" onClick={() => Object.keys(logLogins).indexOf(monthYear) > 0 ? setMonthYear(Object.keys(logLogins)[Object.keys(logLogins).indexOf(monthYear) - 1]) : null}>
																	<FontAwesomeIcon icon={faChevronLeft} size="3x" />
																</div>
																<div className="col-md-6 col-8">
																	<select className="form-control" value={monthYear} onChange={e => setMonthYear(e.target.value)}>
																		{Object.keys(logLogins).map(choiceMonthYear => (
																			<option key={choiceMonthYear} value={choiceMonthYear}>{choiceMonthYear}</option>
																		))}
																		{logLogins[curdate.toLocaleString('default', { year: 'numeric', month: 'long' })] === undefined ? <option key={curdate.toLocaleString('default', { year: 'numeric', month: 'long' })} value={curdate.toLocaleString('default', { year: 'numeric', month: 'long' })}>{curdate.toLocaleString('default', { year: 'numeric', month: 'long' })}</option> : null}
																	</select>
																</div>
																<div role="button" className="col-2" onClick={() => Object.keys(logLogins).indexOf(monthYear) < Object.keys(logLogins).length - 1 ? setMonthYear(Object.keys(logLogins)[Object.keys(logLogins).indexOf(monthYear) + 1]) : null}>
																	<FontAwesomeIcon icon={faChevronRight} size="3x" />
																</div>
															</div>
														</div>
													</div>}
											</div>
											<div className="col-12">
												{logLogins &&
													<HorizontalBar
														data={{
															labels: logLogins[monthYear] !== undefined ? logLogins[monthYear].map(ctx => Object.keys(ctx)) : [],
															datasets: [
																{
																	label: `Total Login - ${monthYear}`,
																	fill: false,
																	lineTension: 0.1,
																	backgroundColor: 'rgba(75,192,192,1)',
																	borderColor: 'rgba(75,192,192,1)',
																	borderCapStyle: 'butt',
																	borderDash: [],
																	borderDashOffset: 0.0,
																	borderJoinStyle: 'miter',
																	pointBorderColor: 'rgba(75,192,192,1)',
																	pointBackgroundColor: '#fff',
																	pointBorderWidth: 1,
																	pointHoverRadius: 5,
																	pointHoverBackgroundColor: 'rgba(75,192,192,1)',
																	pointHoverBorderColor: 'rgba(220,220,220,1)',
																	pointHoverBorderWidth: 2,
																	pointRadius: 1,
																	pointHitRadius: 10,
																	data: logLogins[monthYear] !== undefined ? logLogins[monthYear].map(ctx => parseInt(Object.values(ctx))) : [],
																}
															],
														}}
														height={500}
														options={{
															maintainAspectRatio: false,
															scales: {
																xAxes: [{
																	type: "logarithmic",
																	ticks: {
																		beginAtZero: true,
																		callback: value => (!(value % 10) && Number.isInteger(Math.log10(value))) || value === 0 ? value : null
																	}
																}]
															},
															tooltips: {
																mode: 'index',
																intersect: false,
															},
														}}
													/>}
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</section>
			</div>
		</Dashboard>
	)
}
