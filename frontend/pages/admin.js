import React, { useState, useEffect } from 'react'
import Dashboard from '../components/dashboard'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faDesktop } from '@fortawesome/free-solid-svg-icons'
import Link from 'next/link'
import { Modal } from 'react-bootstrap'
import Swal from 'sweetalert2'
import axios from 'axios'
import qs from 'qs'
import DataTable from 'react-data-table-component'
import Router from 'next/router'

export default function Admin() {
	const [showModalAddAdmin, setShowModalAddAdmin] = useState(false)
	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [showPassword, setShowPassword] = useState(false)
	const [authLevel, setAuthLevel] = useState('1')

	const [admins, setAdmins] = useState(null)
	const [filteredAdmins, setFilteredAdmins] = useState(null)
	const [filterText, setFilterText] = useState('')

	const [showModalChangePass, setShowModalChangePass] = useState(false)
	const [adminToChangePass, setAdminToChangePass] = useState(null)
	const [passwordToChange, setPasswordToChange] = useState('')
	const [showPasswordToChange, setShowPasswordToChange] = useState(false)

	const handleNewAdmin = e => {
		e.preventDefault()

		Swal.fire({
			title: `Tambah Admin ${name}?`,
			text: `Data admin dapat diubah nanti`,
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
						name: name,
						email: email,
						password: password,
						authLevel: authLevel,
					}),
					url: `${process.env.backendApiUrl}/admins`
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
						text: `Admin ${name} berhasil ditambahkan!`,
						icon: 'success',
						timer: 1500,
					})

					setShowModalAddAdmin(false)
					setName('')
					setEmail('')
					setPassword('')
					setShowPassword('')
					setAuthLevel('1')

					axios({
						method: "GET",
						headers: {
							"x-api-key": process.env.xApiKey,
							Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
						},
						url: `${process.env.backendApiUrl}/admins`
					})
						.then(res => {
							if (res.data.data.admins !== admins) {
								setAdmins(res.data.data.admins)
								setFilteredAdmins(res.data.data.admins)
							}
						})
						.catch(err => {
							if (err.response) {
								if (err.response.status == 401) {
									Router.replace('/')
								}
							} else {
								console.log(err)
							}
						})
				}
			}
		})
	}

	const deleteAdmin = (id, adminName) => e => {
		e.preventDefault()

		Swal.fire({
			title: `Hapus Admin ${adminName}?`,
			text: `Data admin tidak akan dapat dikembalikan`,
			icon: 'warning',
			showCancelButton: true,
			confirmButtonText: 'Hapus',
			cancelButtonText: 'Batal',
			showLoaderOnConfirm: true,
			preConfirm: () => {
				return axios({
					method: "DELETE",
					headers: {
						"content-type": "application/x-www-form-urlencoded",
						"x-api-key": process.env.xApiKey,
						Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
					},
					url: `${process.env.backendApiUrl}/admins/${id}`
				})
					.then(res => {
						if (res === 204) {
							return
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
				if (result.value) {
					Swal.fire({
						title: 'Berhasil Dihapus',
						text: `Admin ${adminName} berhasil dihapus!`,
						icon: 'success',
						timer: 1500,
					})

					axios({
						method: "GET",
						headers: {
							"x-api-key": process.env.xApiKey,
							Authorization: `Bearer ${window.localStorage.getItem('accessToken')}`
						},
						url: `${process.env.backendApiUrl}/admins`
					})
						.then(res => {
							if (res.data.data.admins !== admins) {
								setAdmins(res.data.data.admins)
								setFilteredAdmins(res.data.data.admins)
							}
						})
						.catch(err => {
							if (err.response) {
								if (err.response.status == 401) {
									Router.replace('/')
								}
							} else {
								console.log(err)
							}
						})
				}
			}
		})
	}

	const handleChangePass = e => {
		e.preventDefault()

		Swal.fire({
			title: `Ganti password ${adminToChangePass.name}?`,
			text: `Password masih bisa diganti lagi nanti`,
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
						password: passwordToChange,
						id: adminToChangePass.id,
					}),
					url: `${process.env.backendApiUrl}/admins_change`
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
				if (result.value.status === 200) {
					Swal.fire({
						title: 'Berhasil Diubah',
						text: `Password ${adminToChangePass.name} berhasil diubah!`,
						icon: 'success',
						timer: 1500
					})

					setShowModalChangePass(false)
					setAdminToChangePass(null)
					setPasswordToChange('')
				}
			}
		})
	}

	useEffect(() => {
		const accessToken = window.localStorage.getItem('accessToken')

		axios({
			method: "GET",
			headers: {
				"x-api-key": process.env.xApiKey,
				Authorization: `Bearer ${accessToken}`
			},
			url: `${process.env.backendApiUrl}/admins`
		})
			.then(res => {
				if (res.data.data.admins !== admins) {
					setAdmins(res.data.data.admins)
					setFilteredAdmins(res.data.data.admins)
				}
			})
			.catch(err => {
				if (err.response) {
					if (err.response.status == 401) {
						Router.replace('/')
					}
				} else {
					console.log(err)
				}
			})

		return () => {
			setAdmins(null)
		}
	}, [])

	useEffect(() => {
		if (admins) {
			if (filterText === '') {
				setFilteredAdmins(admins)
			} else {
				const lft = filterText.toLowerCase()

				const newFilteredAdmins = admins.filter(admin => (
					admin.id.toString().includes(lft) ||
					admin.name.toLowerCase().includes(lft) ||
					admin.email.toLowerCase().includes(lft) ||
					admin.created_at.toLowerCase().includes(lft) ||
					admin.updated_at.toLowerCase().includes(lft)
				))

				setFilteredAdmins(newFilteredAdmins)
			}
		}

		return () => setFilteredAdmins(admins)
	}, [filterText])

	return (
		<Dashboard title="Manajemen Admin">
			<div className="main-content" style={{ minHeight: "88vh" }}>
				<section className="section">
					<div className="section-header">
						<h1>Manajemen Admin</h1>
					</div>

					<div className="section-body">
						<div className="row">
							<div className="col-12">
								<div className="card">
									<div className="card-header">
										<h4>Manajemen Admin</h4>
										<div className="card-header-action">
											<button className="btn btn-primary" onClick={() => setShowModalAddAdmin(true)}>
												Tambah Admin
											</button>
										</div>
									</div>
									<div className="card-body">
										{filteredAdmins &&
											<DataTable
												defaultSortField="id"
												className="col-12"
												columns={[
													{
														name: 'ID',
														selector: 'id',
														sortable: true,
														width: '56px',
													},
													{
														name: 'Name',
														selector: 'name',
														sortable: true,
													},
													{
														name: 'Email',
														selector: 'email',
														sortable: true,
													},
													{
														name: 'Level',
														selector: 'auth_level',
														sortable: true,
														format: row => row.auth_level === '1' ? 'Superadmin' : 'Admin',
													},
													{
														name: 'Created At',
														selector: 'created_at',
														sortable: true,
													},
													{
														name: 'Updated At',
														selector: 'updated_at',
														sortable: true,
													},
													{
														name: 'Action',
														cell: row => (
															<>
																<button className="btn btn-info btn-sm mr-1 my-1" onClick={() => {
																	setAdminToChangePass({
																		id: row.id,
																		name: row.name
																	})
																	setShowModalChangePass(true)
																}}>Edit</button>
																<button className="btn btn-danger btn-sm mr-1 my-1" onClick={deleteAdmin(row.id, row.name)}>Delete</button>
															</>
														)
													},
												]}
												data={filteredAdmins}
												defaultSortField="id"
												pagination
												actions={
													(
														<div className="form-group">
															<div className="input-group">
																<input key="filterText" type="text" className="form-control" value={filterText} placeholder="Search" onChange={e => setFilterText(e.target.value)} />
																<div className="input-group-append">
																	<button className="btn btn-primary" type="button" onClick={() => setFilterText('')}>X</button>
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
				</section>

				<Modal centered show={showModalAddAdmin} onHide={() => setShowModalAddAdmin(false)}>
					<Modal.Header closeButton>
						<h5 className="modal-title">Tambah Admin</h5>
					</Modal.Header>
					<Modal.Body>
						<form onSubmit={handleNewAdmin} id="newAdmin">
							<div className="form-group">
								<label>Nama</label>
								<input type="text" className="form-control" required value={name} onChange={e => setName(e.target.value)} />
							</div>
							<div className="form-group">
								<label>Email</label>
								<input type="email" className="form-control" required value={email} onChange={e => setEmail(e.target.value)} />
							</div>
							<div className="form-group">
								<label>Password</label>
								<div className="input-group">
									<input id="password" type={showPassword ? "text" : "password"} className="form-control" name="password" required value={password} onChange={e => setPassword(e.target.value)} />
									<div className="input-group-append">
										<button className="btn btn-primary" type="button" onClick={() => setShowPassword(prevState => !prevState)}>{showPassword ? "Hide" : "Show"}</button>
									</div>
								</div>
							</div>
							<div className="form-group">
								<label>Level</label>
								<select className="form-control" required value={authLevel} onChange={e => setAuthLevel(e.target.value)}>
									<option value="1">Superadmin</option>
									<option value="2">Admin</option>
								</select>
							</div>
						</form>
					</Modal.Body>
					<Modal.Footer>
						<button type="submit" className="btn btn-success" form="newAdmin">Tambah</button>
						<button type="button" className="btn btn-secondary">Tutup</button>
					</Modal.Footer>
				</Modal>

				<Modal centered show={showModalChangePass} onHide={() => setShowModalChangePass(false)}>
					<Modal.Header closeButton>
						<h5 className="modal-title">Ganti Password {adminToChangePass ? adminToChangePass.name : ''}</h5>
					</Modal.Header>
					<Modal.Body>
						<form method="post" onSubmit={handleChangePass}>
							<div className="form-group">
								<label>Password Baru</label>
								<div className="input-group">
									<input id="password" type={showPasswordToChange ? "text" : "password"} className="form-control" name="password" required value={passwordToChange} onChange={e => setPasswordToChange(e.target.value)} />
									<div className="input-group-append">
										<button className="btn btn-primary" type="button" onClick={() => setShowPasswordToChange(prevState => !prevState)}>{showPasswordToChange ? "Hide" : "Show"}</button>
									</div>
								</div>
							</div>
							<button className="btn btn-primary btn-block" type="submit">Ubah</button>
						</form>
					</Modal.Body>
				</Modal>
			</div>
		</Dashboard >
	)
}
