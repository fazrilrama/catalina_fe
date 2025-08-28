import React, { useState } from 'react'
import Dashboard from '../components/dashboard'
import Link from 'next/link'
import { Modal } from 'react-bootstrap'
import Swal from 'sweetalert2'
import axios from 'axios'
import qs from 'qs'
import Router from 'next/router'

export default function Apps() {
	const [apps, setApps] = useState(null)
	const [showModal, setShowModal] = useState(false)
	const [appName, setAppName] = useState("")
	const [standsFor, setStandsFor] = useState("")
	const [appDesc, setAppDesc] = useState("")
	const [appUrl, setAppUrl] = useState("")
	const [appCategory, setAppCategory] = useState("")

	const handleNewAppSubmit = e => {
		e.preventDefault()

		Swal.fire({
			title: `Tambah Aplikasi ${appName}?`,
			text: `Data aplikasi dapat diubah nanti`,
			icon: 'warning',
			showCancelButton: true,
			confirmButtonText: 'Tambah',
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
						app_name: appName.trim(),
						stands_for: standsFor,
						description: appDesc,
						link: appUrl,
						category: appCategory,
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
						title: 'Berhasil Ditambah',
						text: `Aplikasi ${appName} berhasil ditambahkan!`,
						icon: 'success',
						timer: 1500,
					})

					setShowModal(false)
					setAppName("")
					setStandsFor("")
					setAppDesc("")
					setAppUrl("")
					setAppCategory("")
					Router.reload()
				}
			}
		})
	}

	return (
		<Dashboard title="Daftar Aplikasi" getApps={appList => setApps(appList)}>
			<div className="main-content" style={{ minHeight: "88vh" }}>
				<section className="section">
					<div className="section-header">
						<h1>Daftar Aplikasi</h1>
						<button type="button" className="btn btn-primary ml-auto" onClick={() => setShowModal(true)}>Tambah Aplikasi</button>
					</div>
					<div className="section-body">
						{apps && Object.keys(apps).map(category => (
							<div className="app-section" id={encodeURI(category).toLowerCase()} key={decodeURI(category).toLowerCase()}>
								<h2 className="section-title">{decodeURI(category)}</h2>
								<div className="card card-primary">
									<div className="card-body">
										<div className="list-group">
											{Object.keys(apps[category]).map(key => (
												<Link key={key} href="/app/[category]/[app]" as={`/app/${category.toLowerCase()}/${encodeURI(apps[category][key].name.toLowerCase())}`}>
													<a className="list-group-item list-group-item-action flex-column align-items-start">
														<div className="row">
															<div className="col-md-1 text-center text-md-left my-auto">
																<h3 className="mb-md-0"><span className="badge badge-secondary">{apps[category][key].name.charAt(0)}</span></h3>
															</div>
															<div className="col-md-2 text-center text-md-left my-auto">
																<h5 className="mb-md-0">{apps[category][key].name}</h5>
															</div>
															<div className="col-md-3 text-center text-md-left my-auto">
																<p className="font-italic mb-md-0">{apps[category][key].stands_for}</p>
															</div>
															<div className="col-md-5 text-center text-md-left my-auto">
																<p className="mb-md-0">{apps[category][key].desc}</p>
															</div>
															<div className="col-md-1 text-center text-md-right my-auto">
																<button type="button" className="btn btn-info">View</button>
															</div>
														</div>
													</a>
												</Link>
											))}
										</div>
									</div>
								</div>
							</div>
						))}
					</div>
				</section>

				<Modal centered size="lg" show={showModal} onHide={() => setShowModal(false)}>
					<Modal.Header closeButton>
						<h5 className="modal-title">Tambah Aplikasi</h5>
					</Modal.Header>
					<Modal.Body>
						<form onSubmit={handleNewAppSubmit} id="newApp">
							<h5>Informasi</h5>
							<div className="form-row">
								<div className="form-group col-md-4">
									<label>Nama Aplikasi</label>
									<input type="text" className="form-control" required value={appName} onChange={e => setAppName(e.target.value.toUpperCase())} />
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
									<select className="form-control" required value={appCategory} onChange={e => setAppCategory(e.target.value)}>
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
						<button type="submit" className="btn btn-success" form="newApp">Tambah</button>
						<button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Tutup</button>
					</Modal.Footer>
				</Modal>
			</div>
		</Dashboard >
	)
}
