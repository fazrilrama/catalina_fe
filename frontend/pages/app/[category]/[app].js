import React, { useState, useEffect } from 'react'
import Dashboard from '../../../components/dashboard'
import axios from 'axios'
import qs from 'qs'
import Router from 'next/router'
import DataTable from 'react-data-table-component'
import { Modal } from 'react-bootstrap'
import Swal from 'sweetalert2'
import { Bar } from 'react-chartjs-2'
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faRedo, faQuestion, faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons'
import XLSX from 'xlsx'

function App({ category, appName }) {
	const [appInfo, setAppInfo] = useState(null)
	const [docs, setDocs] = useState(null)
	const [filterText, setFilterText] = useState("")
	const [docTypes, setDocTypes] = useState(null)
	const [filterType, setFilterType] = useState("")

	const [showModalEdit, setShowModalEdit] = useState(false)
	const [newAppName, setNewAppName] = useState("")
	const [standsFor, setStandsFor] = useState("")
	const [appDesc, setAppDesc] = useState("")
	const [appUrl, setAppUrl] = useState("")
	const [newAppCategory, setNewAppCategory] = useState("")

	const [showModalDoc, setShowModalDoc] = useState(false)
	const documentInput = React.createRef()
	const [newDocType, setNewDocType] = useState('Lainnya')

	const [showModalDocEdit, setShowModalDocEdit] = useState(false)
	const [idDocEdit, setIdDocEdit] = useState(null)
	const [nameDocEdit, setNameDocEdit] = useState(null)
	const [typeDocEdit, setTypeDocEdit] = useState('Lainnya')

	const [showModalLogLogin, setShowModalLogLogin] = useState(false)
	const [appLogLoginUrl, setAppLogLoginUrl] = useState("")
	const [appXapikey, setAppXapikey] = useState("")
	const [appBearer, setAppBearer] = useState("")

	const [appLogins, setAppLogins] = useState(null)
	const [lastUpdate, setLastUpdate] = useState(null)
	const curdate = new Date()
	const [curLoginMonthYear, setCurLoginMonthYear] = useState(curdate.toLocaleString('default', { year: 'numeric', month: 'long' }))
	const [loginMonthYearList, setLoginMonthYearList] = useState([curdate.toLocaleString('default', { year: 'numeric', month: 'long' })])

	const [refreshLoading, setRefreshLoading] = useState(false)

	const getAppData = () => {
		const accessToken = window.localStorage.getItem('accessToken')

		axios({
			method: "GET",
			headers: {
				"x-api-key": process.env.xApiKey,
				Authorization: `Bearer ${accessToken}`
			},
			url: `${process.env.backendApiUrl}/app/${category}/${appName}`
		})
			.then(res => {
				if (res.data.status === 200) {
					setAppInfo(res.data.data.app_info)
					setDocs(res.data.data.documents)
					setDocTypes(res.data.data.doc_types)
				}
			})
			.catch(error => {
				if (error.response) {
					if (error.response.status == 401) {
						window.localStorage.removeItem('accessToken')
						Router.replace('/login')
					}
					if (error.response.status !== 500) {
						Router.replace('/apps')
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

	useEffect(() => {
		getAppData()
		setFilterType("")
		getDailyLogins()

		return () => {
			setAppInfo(null)
			setDocs(null)
			setDocTypes(null)
			setFilterText("")
			setFilterType("")
			setAppLogins(null)
			setLastUpdate(null)
			setCurLoginMonthYear(curdate.toLocaleString('default', { year: 'numeric', month: 'long' }))
			setLoginMonthYearList([curdate.toLocaleString('default', { year: 'numeric', month: 'long' })])
		}
	}, [category, appName])

	useEffect(() => {
		if (appInfo) {
			setNewAppName(appInfo.app_name)
			setStandsFor(appInfo.stands_for)
			setAppDesc(appInfo.description)
			setAppUrl(appInfo.link)
			setNewAppCategory(appInfo.category)
			setAppLogLoginUrl(appInfo.logloginurl)
			setAppXapikey(appInfo.xapikey)
			setAppBearer(appInfo.bearer)
		}

		return () => {
			setNewAppName("")
			setStandsFor("")
			setAppDesc("")
			setAppUrl("")
			setNewAppCategory("")
			setAppLogLoginUrl("")
			setAppXapikey("")
			setAppBearer("")
		}
	}, [appInfo])

	const handleEditAppSubmit = e => {
		e.preventDefault()

		Swal.fire({
			title: `Ubah Data Aplikasi #${appInfo.id}?`,
			text: `Data aplikasi dapat diubah lagi nanti`,
			icon: 'warning',
			showCancelButton: true,
			confirmButtonText: 'Ubah',
			cancelButtonText: 'Batal',
			showLoaderOnConfirm: true,
			preConfirm: () => {
				return axios({
					method: "POST",
					headers: {
						"content-type": "application/x-www-form-urlencoded",
						"x-api-key": process.env.xApiKey,
						Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
					},
					data: qs.stringify({
						app_name: newAppName.trim(),
						stands_for: standsFor,
						description: appDesc,
						link: appUrl,
						category: newAppCategory,
						id: appInfo.id,
					}),
					url: `${process.env.backendApiUrl}/apps`
				})
					.then(res => {
						if (res.data.data === 'success') {
							return res.data
						}
					})
					.catch(err => {
						Swal.showValidationMessage(
							`Request failed: ${err.response.data.msg}`
						)
					})
			}
		}).then((result) => {
			if (result.value) {
				if (result.value.data === 'success') {
					Swal.fire({
						title: 'Berhasil Diubah',
						text: `Aplikasi #${appInfo.id} berhasil diubah!`,
						icon: 'success',
						timer: 1500
					})

					setShowModalEdit(false)
					Router.reload()
				}
			}
		})
	}

	const handleAddDocumentSubmit = e => {
		e.preventDefault()

		Swal.fire({
			title: `Tambah Dokumen?`,
			text: `Dokumen yang akan ditambahkan: ${newDocType} - ${documentInput.current.files[0].name}`,
			icon: 'warning',
			showCancelButton: true,
			confirmButtonText: 'Tambah',
			cancelButtonText: 'Batal',
			showLoaderOnConfirm: true,
			preConfirm: () => {
				const formData = new FormData()

				formData.append("appDocument", documentInput.current.files[0])
				formData.append("docType", newDocType)

				return axios({
					method: "POST",
					headers: {
						"content-type": "multipart/form-data",
						"x-api-key": process.env.xApiKey,
						Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
					},
					data: formData,
					url: `${process.env.backendApiUrl}/docs/${appInfo.category}/${appInfo.app_name}`
				})
					.then(res => {
						if (res.data.status === 201) {
							return res.data
						}
					})
					.catch(err => {
						Swal.showValidationMessage(
							`Request failed: ${err.response.data.msg}`
						)
					})
			}
		}).then((result) => {
			if (result.value) {
				if (result.value.status === 201) {
					Swal.fire({
						title: 'Berhasil Ditambahkan',
						text: `Berhasil ditambahkan: ${result.value.data.type} - ${result.value.data.name}`,
						icon: 'success',
						timer: 1500
					})

					setNewDocType('Lainnya')
					setShowModalDoc(false)
					getAppData()
				}
			}
		})
	}

	const handleEditDocSubmit = e => {
		e.preventDefault()

		Swal.fire({
			title: `Edit Tipe Dokumen #${idDocEdit}?`,
			text: `Tipe dokumen ${nameDocEdit} akan menjadi ${typeDocEdit}`,
			icon: 'warning',
			showCancelButton: true,
			confirmButtonText: 'Ubah',
			cancelButtonText: 'Batal',
			showLoaderOnConfirm: true,
			preConfirm: () => {
				return axios({
					method: "PUT",
					headers: {
						"content-type": "application/x-www-form-urlencoded",
						"x-api-key": process.env.xApiKey,
						Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
					},
					data: qs.stringify({
						type: typeDocEdit,
						id: idDocEdit,
					}),
					url: `${process.env.backendApiUrl}/docs/${appInfo.category}/${appInfo.app_name}`
				})
					.then(res => {

						if (res.data.status === 200) {
							return res.data
						}
					})
					.catch(err => {
						Swal.showValidationMessage(
							`Request failed: ${err.response.data.msg}`
						)
					})
			}
		}).then((result) => {
			if (result.value) {
				if (result.value.status === 200) {
					Swal.fire({
						title: 'Berhasil Diubah',
						text: `Tipe file berhasil diubah!`,
						icon: 'success',
						timer: 1500
					})

					setShowModalDocEdit(false)
					setIdDocEdit(null)
					setNameDocEdit(null)
					setTypeDocEdit(null)
					getAppData()
				}
			}
		})
	}

	const handleDeleteDoc = (id, name) => e => {
		e.preventDefault()

		Swal.fire({
			title: `Hapus Dokumen #${id}?`,
			text: `Dokumen ${name} akan terhapus dan tidak bisa dipulihkan!`,
			icon: 'warning',
			showCancelButton: true,
			confirmButtonText: 'Hapus',
			cancelButtonText: 'Batal',
			showLoaderOnConfirm: true,
			preConfirm: () => {
				return axios({
					method: "DELETE",
					headers: {
						"x-api-key": process.env.xApiKey,
						Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
					},
					url: `${process.env.backendApiUrl}/docs/${appInfo.category}/${appInfo.app_name}/${id}`
				})
					.then(res => {

						if (res.data.status === 200) {
							return res.data
						}
					})
					.catch(err => {
						Swal.showValidationMessage(
							`Request failed: ${err.response.data.msg}`
						)
					})
			}
		}).then((result) => {
			if (result.value) {
				if (result.value.status === 200) {
					Swal.fire({
						title: 'Berhasil Dihapus',
						text: `File ${name} telah dihapus!`,
						icon: 'success',
						timer: 1500
					})

					getAppData()
				}
			}
		})
	}

	const getDailyLogins = () => {
		const accessToken = window.localStorage.getItem('accessToken')

		axios({
			method: "GET",
			headers: {
				"x-api-key": process.env.xApiKey,
				Authorization: `Bearer ${accessToken}`
			},
			url: `${process.env.backendApiUrl}/logins/${appName}`
		})
			.then(res => {
				if (res.data.status === 200) {
					if (res.data.data.logins.length !== 0) {
						setAppLogins(res.data.data.logins)
						setLastUpdate(res.data.data.last_update > 0 ? `${new Date(parseInt(res.data.data.last_update) * 1000).toLocaleString("en-GB")} UTC+7` : "")

						let countMonthYearList = []

						res.data.data.logins.map(dateCount => {
							const loginDate = new Date(dateCount.login_date)
							const monthYear = loginDate.toLocaleString('default', { year: 'numeric', month: 'long' })

							if (!countMonthYearList.includes(monthYear)) {
								countMonthYearList.unshift(monthYear)
							}
						})

						setCurLoginMonthYear(countMonthYearList[countMonthYearList.length - 1])
						console.log(countMonthYearList[countMonthYearList.length - 1])
						setLoginMonthYearList(countMonthYearList)
					}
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

	const handleCurrentMonthYear = e => {
		e.preventDefault()
		setCurLoginMonthYear(e.target.value)
	}

	const handleLogLoginInfoSubmit = e => {
		e.preventDefault()

		Swal.fire({
			title: `Ubah Info Log Login ${newAppName}?`,
			text: `Data log login dapat diubah lagi nanti`,
			icon: 'warning',
			showCancelButton: true,
			confirmButtonText: 'Ubah',
			cancelButtonText: 'Batal',
			showLoaderOnConfirm: true,
			preConfirm: () => {
				return axios({
					method: "POST",
					headers: {
						"content-type": "application/x-www-form-urlencoded",
						"x-api-key": process.env.xApiKey,
						Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
					},
					data: qs.stringify({
						app_name: newAppName,
						category: newAppCategory,
						logloginurl: appLogLoginUrl,
						xapikey: appXapikey,
						bearer: appBearer,
					}),
					url: `${process.env.backendApiUrl}/loglogininfo`
				})
					.then(res => {
						if (res.data.data === 'success') {
							return res.data
						}
					})
					.catch(err => {
						Swal.showValidationMessage(
							`Request failed: ${err.response.data.msg}`
						)
					})
			}
		}).then((result) => {
			if (result.value) {
				if (result.value.data === 'success') {
					Swal.fire({
						title: 'Berhasil Diubah',
						text: `Info Log Login ${newAppName} berhasil diubah!`,
						icon: 'success',
						timer: 1500
					})

					setShowModalEdit(false)
					Router.replace(`/app/${newAppCategory.toLowerCase()}/${newAppName.toLowerCase()}`)
				}
			}
		})
	}

	const refreshLogLogin = () => {
		setRefreshLoading(true)
		const accessToken = window.localStorage.getItem('accessToken')

		axios({
			method: "GET",
			headers: {
				"x-api-key": process.env.xApiKey,
				Authorization: `Bearer ${accessToken}`
			},
			url: `${process.env.backendApiUrl}/logins_refresh/${category}/${appName}`
		})
			.then(res => {
				if (res.data.status === 200) {
					setRefreshLoading(false)
					getDailyLogins()
				}
			})
			.catch(error => {
				if (error.response) {
					if (error.response.status == 401) {
						window.localStorage.removeItem('accessToken')
						Router.replace('/login')
					} else if (error.response.status == 422) {
						setRefreshLoading(false)
						Swal.fire({
							title: 'Gagal Refresh',
							text: `Tidak dapat refresh data login: ${error.response.data.msg}`,
							icon: 'error',
						})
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
		let exportData = [["Tanggal", "Total Login"]]

		appLogins.filter(appLogin => new Date(appLogin.login_date).toLocaleString('default', { year: 'numeric', month: 'long' }) === curLoginMonthYear).reverse().forEach(ctx => {
			exportData.push([new Date(ctx.login_date).toLocaleString('default', { day: 'numeric', year: 'numeric', month: 'long' }), ctx.count])
		})

		exportData.push([])
		exportData.push([`Data diambil ${currentDate.toLocaleString("en-GB")} UTC+7`])

		const ws = XLSX.utils.aoa_to_sheet(exportData)
		const wb = XLSX.utils.book_new()
		XLSX.utils.book_append_sheet(wb, ws, `${curLoginMonthYear}`)
		XLSX.writeFile(wb, `Log Login-${appInfo.app_name}-${curLoginMonthYear}-${currentDate.getTime()}.xlsx`)
	}

	const handleTotalLogin = () => {
		const LoginCountArr = appLogins.filter(appLogin => new Date(appLogin.login_date).toLocaleString('default', { year: 'numeric', month: 'long' }) === curLoginMonthYear).map(dateCount => dateCount.count)

		return LoginCountArr.length > 0 ? LoginCountArr.reduce((acc, cur) => acc + cur) : 0
	}

	return (
		<Dashboard title={appName}>
			<div className="main-content" style={{ minHeight: "88vh" }}>
				<section className="section">
					<div className="section-header">
						<h1 className="mb-2">{appName}</h1>
						<div className="ml-auto">
							{appInfo &&
								<>
									<a className="btn btn-info mb-2" href={appInfo.link} target="_blank">Link {appName}</a>
									<button type="button" className="btn btn-primary mx-2 mb-2" onClick={() => setShowModalEdit(true)}>Edit {appName}</button>
									<button type="button" className="btn btn-success mb-2" onClick={() => setShowModalLogLogin(true)}>Edit Log Login</button>
								</>}
							{!appInfo &&
								<SkeletonTheme color="#EBEBEB" highlightColor="#E3E3E3">
									<Skeleton height={30} width={200} />
								</SkeletonTheme>}
						</div>
					</div>
					<div className="section-body">
						{!appInfo &&
							<SkeletonTheme color="#EBEBEB" highlightColor="#E3E3E3">
								<Skeleton height={40} width="100%" count={5} className="my-4" />
							</SkeletonTheme>}
						{appInfo &&
							<>
								<h2 className="section-title">{appInfo.stands_for}</h2>
								<p className="section-lead">
									{appInfo.description} - <a href={appInfo.link} target="_blank">{appInfo.link}</a>
								</p>
								<div className="row">
									<div className="col-12">
										<div className="card">
											<div className="card-header">
												<h4>Log Login {appName}</h4>
												{appInfo.logloginurl && appInfo.xapikey && appInfo.bearer &&
													<div className="card-header-action">
														<div className="btn-group">
															{lastUpdate && <button className="btn btn-success" onClick={exportFile}>Export {curLoginMonthYear}</button>}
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
													</div>}
											</div>
											<div className="card-body">
												<div className="row">
													{lastUpdate &&
														<>
															<div className="col-md-6 my-auto">
																Last Change: {lastUpdate}
															</div>
															{loginMonthYearList &&
																<div className="col-md-6">
																	<div className="row justify-content-md-end justify-content-center text-center">
																		<div role="button" className="col-2" onClick={() => loginMonthYearList.indexOf(curLoginMonthYear) > 0 ? setCurLoginMonthYear(loginMonthYearList[loginMonthYearList.indexOf(curLoginMonthYear) - 1]) : null}>
																			<FontAwesomeIcon icon={faChevronLeft} size="3x" />
																		</div>
																		<div className="col-md-6 col-8">
																			<select className="form-control" value={curLoginMonthYear} onChange={handleCurrentMonthYear}>
																				{loginMonthYearList.map(monthYearSelect => (
																					<option key={monthYearSelect} value={monthYearSelect}>{monthYearSelect}</option>
																				))}
																			</select>
																		</div>
																		<div role="button" className="col-2" onClick={() => loginMonthYearList.indexOf(curLoginMonthYear) < loginMonthYearList.length - 1 ? setCurLoginMonthYear(loginMonthYearList[loginMonthYearList.indexOf(curLoginMonthYear) + 1]) : null}>
																			<FontAwesomeIcon icon={faChevronRight} size="3x" />
																		</div>
																	</div>
																</div>}
														</>}
													{appLogins ? (
														<>
															<div className="col-12 mt-2">
																<Bar
																	data={{
																		labels: appLogins.filter(appLogin => new Date(appLogin.login_date).toLocaleString('default', { year: 'numeric', month: 'long' }) === curLoginMonthYear)
																			.map(dateCount => new Date(dateCount.login_date).getDate()).reverse(),
																		datasets: [
																			{
																				type: 'line',
																				label: `7-Day Average - ${curLoginMonthYear}`,
																				fill: false,
																				borderColor: '#F4AB33',
																				lineTension: 0.2,
																				borderWidth: 4,
																				data: (() => {
																					const monthYearDate = new Date(curLoginMonthYear)
																					const lastMonthYearDate = new Date(monthYearDate.getFullYear(), monthYearDate.getMonth() + 1, monthYearDate.getDate() - 1)

																					const appLoginFilter = appLogins.filter(appLogin => {
																						const loginDate = new Date(appLogin.login_date).setHours(0, 0, 0, 0)

																						return loginDate - monthYearDate >= (6 * -86400000) && loginDate - lastMonthYearDate <= 0
																					})

																					const initData = appLoginFilter.map(dateCount => dateCount.count)

																					let concattedData = initData

																					if (new Date().getMonth() !== lastMonthYearDate.getMonth()) {
																						if (loginMonthYearList.indexOf(curLoginMonthYear) > 0) {
																							const lastDateInMonth = lastMonthYearDate.getDate()
																							const dateData = appLoginFilter.map(dateCount => new Date(dateCount.login_date).getDate())

																							let lastDate = lastDateInMonth

																							if (dateData.length > 0) {
																								if (dateData[0] < lastDateInMonth) {
																									lastDate = dateData[0]
																								}
																							}

																							if (initData.length !== lastDate + 6) {
																								concattedData = initData.concat(new Array(lastDate + 6 - initData.length).fill(0))
																							}
																						} else {
																							concattedData = initData.concat(new Array(6).fill(0))
																						}
																					} else {
																						if (loginMonthYearList.length === 1) {
																							concattedData = initData.concat(new Array(6).fill(0))
																						}
																					}

																					return concattedData.reverse()
																						.reduce((arr, val, idx, src) => {
																							if (idx > 5) {
																								const sum = src.slice(idx - 6, idx + 1).reduce((total, current) => total + current)
																								return [...arr, Math.round(100 * sum / 7) / 100]
																							}

																							return arr
																						}, [])
																				})()
																			},
																			{
																				label: `Daily Login - ${curLoginMonthYear}`,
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
																				data: appLogins.filter(appLogin => new Date(appLogin.login_date).toLocaleString('default', { year: 'numeric', month: 'long' }) === curLoginMonthYear).map(dateCount => dateCount.count).reverse()
																			},
																		],
																	}}
																	height={450}
																	options={{
																		maintainAspectRatio: false,
																		scales: {
																			yAxes: [{
																				ticks: {
																					beginAtZero: true
																				}
																			}]
																		},
																		tooltips: {
																			mode: 'index',
																			intersect: false,
																			callbacks: {
																				title: (tooltipItem) => `${tooltipItem[0].label} ${curLoginMonthYear}`
																			}
																		},
																	}}
																/>
															</div>
															<div className="col-12 my-3 text-center">
																<h4>{curLoginMonthYear} Total: {handleTotalLogin()}</h4>
															</div>
														</>) : (
															<div className="col-12 text-center">
																{appInfo.logloginurl && appInfo.xapikey && appInfo.bearer ? (
																	<div className="empty-state py-3">
																		<div className="empty-state-icon">
																			<FontAwesomeIcon icon={faQuestion} size="3x" color="white" />
																		</div>
																		<h2>No log login data</h2>
																		<p className="lead">
																			Silakan menekan tombol refresh untuk mendapatkan data log login terbaru
                      													</p>
																		<button className="btn btn-primary mt-4" onClick={refreshLogLogin}>
																			{!refreshLoading && (<>Refresh <FontAwesomeIcon icon={faRedo} className="d-inline" /></>)}
																			{refreshLoading &&
																				<div className="d-flex justify-content-center">
																					<div className="spinner-border" role="status">
																						<span className="sr-only">Loading...</span>
																					</div>
																				</div>}
																		</button>
																	</div>
																) : (
																		<div className="empty-state py-3">
																			<div className="empty-state-icon bg-success">
																				<FontAwesomeIcon icon={faQuestion} size="3x" color="white" />
																			</div>
																			<h2>No log login API</h2>
																			<p className="lead">
																				Silakan menambahkan data kredensial log login aplikasi
                      														</p>
																			<button type="button" className="btn btn-success" onClick={() => setShowModalLogLogin(true)}>Edit Log Login</button>
																		</div>
																	)
																}
															</div>)
													}
												</div>
											</div>
										</div>
									</div>
									<div className="col-12">
										<div className="card">
											<div className="card-header">
												<h4>Documents</h4>
												<div className="card-header-action">
													<button className="btn btn-primary" onClick={() => setShowModalDoc(true)}>
														Tambah Dokumen
                      								</button>
												</div>
											</div>
											<div className="card-body">
												<div className="row">
													<div className="col-12">
														{docTypes && Object.keys(docTypes).map(type => (
															<button type="button" className={`btn mr-2 mb-2 ${filterType === type ? "btn-light" : "btn-dark"}`} key={appName + '-' + encodeURI(type)} onClick={() => setFilterType(type)}>
																{type} <span className="badge badge-danger">{docTypes[type]}</span>
															</button>
														))}
														{filterType &&
															<button type="button" className={`btn mr-2 mb-2 btn-danger`} onClick={() => setFilterType("")}>X</button>
														}
													</div>
													{docs &&
														<DataTable
															defaultSortField="id"
															defaultSortAsc={false}
															className="col-12"
															columns={[{
																name: 'ID',
																selector: 'id',
																sortable: true,
																width: '56px',
															},
															{
																name: 'File Name',
																selector: 'file_name',
																sortable: true,
															},
															{
																name: 'Extension',
																selector: 'ext',
																sortable: true,
																width: '84px',
																conditionalCellStyles: [["PDF"], ["DOC", "DOCX"], ["XLS", "XLSX", "CSV"], ["PPT", "PPTX"], ["JPEG", "JPG", "PNG"]].map((ctx, i) => ({
																	when: row => ctx.includes(row.ext),
																	style: {
																		backgroundColor: ["#ffa426", "#6777ef", "#63ed7a", "#fc544b", "#3abaf4"][i]
																	}
																}))
															},
															{
																name: 'Size',
																selector: row => parseInt(row.size),
																sortable: true,
																width: '84px',
																format: row => {
																	const size = parseInt(row.size)

																	if (size === -1) {
																		return size
																	} else if (size < 1024) {
																		return `${size} B`
																	} else if (size < 1048576) {
																		return `${Math.round(size / 1024)} KB`
																	} else if (size < 1073741824) {
																		return `${Math.round(size / 1048576)} MB`
																	} else {
																		return `${Math.round(size / 1073741824)} GB`
																	}
																}
															},
															{
																name: 'Type',
																selector: 'type',
																sortable: true,
																width: '156px',
															},
															{
																name: 'Inserted',
																selector: 'created_at',
																sortable: true,
																width: '200px'
															},
															{
																name: 'Action',
																cell: row => (
																	<>
																		<a className="btn btn-info btn-sm mr-1 my-1" href={`${process.env.backendDocUrl}/${row.file_name}`} target="_blank">View</a>
																		<button className="btn btn-success btn-sm mr-1 my-1" onClick={() => {
																			setShowModalDocEdit(true)
																			setIdDocEdit(row.id)
																			setNameDocEdit(row.file_name)
																			setTypeDocEdit(row.type)
																		}}>Edit</button>
																		<button className="btn btn-danger btn-sm mr-1 my-1" onClick={handleDeleteDoc(row.id, row.file_name)}>Delete</button>
																	</>
																)
															},
															]}
															data={docs.filter(doc => {
																const lft = filterText.toLowerCase()
																if (filterType !== "") {
																	if (doc.type === filterType) {
																		return (
																			doc.id.toString().includes(lft) ||
																			doc.file_name.toLowerCase().includes(lft) ||
																			doc.ext.includes(lft) ||
																			doc.type.toLowerCase().includes(lft) ||
																			doc.created_at.includes(lft)
																		)
																	}
																} else {
																	return (
																		doc.id.toString().includes(lft) ||
																		doc.file_name.toLowerCase().includes(lft) ||
																		doc.ext.includes(lft) ||
																		doc.type.toLowerCase().includes(lft) ||
																		doc.created_at.includes(lft)
																	)
																}

																return false
															})}
															pagination
															actions={
																(
																	<div className="form-group">
																		<div className="input-group">
																			<input key="filterText" type="text" className="form-control" value={filterText} placeholder="Search" onChange={e => setFilterText(e.target.value)} />
																			<div className="input-group-append">
																				<button className="btn btn-primary" type="button" onClick={() => setFilterText("")}>X</button>
																			</div>
																		</div>
																	</div>
																)
															}
															customStyles={{
																rows: {
																	style: {
																		minHeight: '32px',
																	}
																}
															}}
														/>}
												</div>
											</div>
										</div>
									</div>
								</div>
							</>}
					</div>
				</section>

				{appInfo &&
					<>
						<Modal centered size="lg" show={showModalEdit} onHide={() => setShowModalEdit(false)}>
							<Modal.Header closeButton>
								<h5 className="modal-title">Edit Aplikasi {appName}</h5>
							</Modal.Header>
							<Modal.Body>
								<form onSubmit={handleEditAppSubmit} id="editApp">
									<h5>Informasi</h5>
									<div className="form-row">
										<div className="form-group col-md-4">
											<label>Nama Aplikasi</label>
											<input type="text" className="form-control" required value={newAppName} onChange={e => setNewAppName(e.target.value.toUpperCase())} />
										</div>
										<div className="form-group col-md-8">
											<label>Kepanjangan</label>
											<input type="text" className="form-control" required value={standsFor} onChange={e => setStandsFor(e.target.value)} />
										</div>
									</div>
									<div className="form-group">
										<label>Deskripsi</label>
										<textarea className="form-control" value={appDesc} onChange={e => setAppDesc(e.target.value)} />
									</div>
									<div className="form-row">
										<div className="form-group col-md-8">
											<label>URL</label>
											<input type="url" className="form-control" required value={appUrl} onChange={e => setAppUrl(e.target.value)} />
										</div>
										<div className="form-group col-md-4">
											<label>Kategori</label>
											<select className="form-control" required value={newAppCategory} onChange={e => setNewAppCategory(e.target.value)}>
												<option value="">--Pilih--</option>
												{process.env.categories.map(cat => (
													<option value={cat} key={cat}>{decodeURI(cat)}</option>
												))}
											</select>
										</div>
									</div>
								</form>
							</Modal.Body>
							<Modal.Footer>
								<button type="submit" className="btn btn-success" form="editApp">Ubah</button>
								<button type="button" className="btn btn-secondary" onClick={() => setShowModalEdit(false)}>Tutup</button>
							</Modal.Footer>
						</Modal>

						<Modal centered show={showModalDoc} onHide={() => setShowModalDoc(false)}>
							<Modal.Header closeButton>
								<h5 className="modal-title">Tambah Dokumen</h5>
							</Modal.Header>
							<Modal.Body>
								<form encType="multipart/form-data" method="post" onSubmit={handleAddDocumentSubmit}>
									<div className="form-group">
										<label>Document</label>
										<input type="file" className="form-control" id="appDocument" required ref={documentInput} />
									</div>
									<div className="form-group">
										<label>Type</label>
										<select className="form-control" required value={newDocType} onChange={e => setNewDocType(e.target.value)}>
											{process.env.docTypes.map(cat => (
												<option value={cat} key={cat}>{cat}</option>
											))}
										</select>
									</div>
									<button className="btn btn-primary btn-block" type="submit">Tambah</button>
								</form>
							</Modal.Body>
						</Modal>

						<Modal centered show={showModalDocEdit} onHide={() => setShowModalDocEdit(false)}>
							<Modal.Header closeButton>
								<h5 className="modal-title">Edit Dokumen #{idDocEdit}</h5>
							</Modal.Header>
							<Modal.Body>
								<form method="post" onSubmit={handleEditDocSubmit}>
									<div className="form-group">
										<label>Document</label>
										<input type="text" className="form-control" id="appDocument" defaultValue={nameDocEdit} disabled />
									</div>
									<div className="form-group">
										<label>Type</label>
										<select className="form-control" required value={typeDocEdit} onChange={e => setTypeDocEdit(e.target.value)}>
											{process.env.docTypes.map(cat => (
												<option value={cat} key={cat}>{cat}</option>
											))}
										</select>
									</div>
									<button className="btn btn-primary btn-block" type="submit">Ubah</button>
								</form>
							</Modal.Body>
						</Modal>

						<Modal centered size="lg" show={showModalLogLogin} onHide={() => setShowModalLogLogin(false)}>
							<Modal.Header closeButton>
								<h5 className="modal-title">Info Log Login {appName}</h5>
							</Modal.Header>
							<Modal.Body>
								<form onSubmit={handleLogLoginInfoSubmit} id="logLoginInfo">
									<h5>Kredensial</h5>
									<div className="form-group">
										<label>Log Login URL</label>
										<input type="url" className="form-control" value={appLogLoginUrl} onChange={e => setAppLogLoginUrl(e.target.value)} />
									</div>
									<div className="form-group">
										<label>X-Api-Key</label>
										<input type="text" className="form-control" value={appXapikey} onChange={e => setAppXapikey(e.target.value)} />
									</div>
									<div className="form-group">
										<label>Bearer Token</label>
										<input type="text" className="form-control" value={appBearer} onChange={e => setAppBearer(e.target.value)} />
									</div>
								</form>
							</Modal.Body>
							<Modal.Footer>
								<button type="submit" className="btn btn-success" form="logLoginInfo">Submit</button>
								<button type="button" className="btn btn-secondary" onClick={() => setShowModalLogLogin(false)}>Tutup</button>
							</Modal.Footer>
						</Modal>
					</>
				}
			</div>
		</Dashboard >
	)
}

export async function getServerSideProps({ query }) {
	return {
		props: {
			category: query.category,
			appName: query.app.toUpperCase()
		}
	}
}

export default App
