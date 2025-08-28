import React, { useState, useEffect } from 'react'
import axios from 'axios'
import qs from 'qs'
import md5 from 'md5'
import Router from 'next/router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCommentsDollar, faRedo } from '@fortawesome/free-solid-svg-icons'
import Wrapper from '../components/wrapper'
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton'

function Login({ query }) {
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [showPassword, setShowPassword] = useState(false)
	const [captcha, setCaptcha] = useState('')
	const [captchaImage, setCaptchaImage] = useState(null)
	const [captchaWord, setCaptchaWord] = useState(null)
	const [loading, setLoading] = useState(true)
	const [submitting, setSubmitting] = useState(false)
	const [message, setMessage] = useState(null)
	const [msgType, setMsgType] = useState(null)

	const refreshCaptcha = () => {
		setMessage(null)
		setMsgType(null)
		generateCaptcha()
	}

	const generateCaptcha = () => {
		setCaptchaImage(null)

		axios({
			method: "GET",
			headers: {
				"x-api-key": process.env.xApiKey
			},
			url: `${process.env.backendApiUrl}/generate_captcha`
		})
			.then(res => {
				setCaptchaImage(res.data.data.filename)
				setCaptchaWord(res.data.data.word)
			}).
			catch(error => {
				setCaptchaImage('none')
				setMsgType('danger')
				if (error.response) {
					setMessage(error.response.data.msg)
				} else if (error.request) {
					setMessage("Error Connecting to Backend")
				} else {
					setMessage(error.message)
				}
			})
	}

	useEffect(() => {
		if (query.hasOwnProperty('token')) {
			const ssotoken = atob(query.token)
			window.localStorage.setItem('accessToken', ssotoken)
		}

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
						if (res.data.data === 'success') {
							Router.replace('/')
						}
					}
				})
				.catch(err => {
					if (err.response) {
						if (err.response.status == 401) {
							window.localStorage.removeItem('accessToken')
							setLoading(false)
						}
					} else {
						console.log(err)
					}
				})
		} else {
			setLoading(false)
		}

		generateCaptcha()
	}, [])

	const submitForm = e => {
		e.preventDefault()
		setSubmitting(true)
	}

	useEffect(() => {
		if (submitting) {
			if (md5(captcha) === captchaWord) {
				axios({
					method: "POST",
					headers: {
						"content-type": "application/x-www-form-urlencoded",
						"x-api-key": process.env.xApiKey
					},
					data: qs.stringify({
						email: email,
						password: password,
						captcha: captcha,
					}),
					url: `${process.env.backendApiUrl}/login`
				})
					.then(res => {
						setSubmitting(false)
						if (res.data.status == 200) {
							setMessage(`Anda berhasil masuk, ${JSON.parse(atob(res.data.token.split(".")[1])).name}`)
							setMsgType('success')
							window.localStorage.setItem('accessToken', res.data.token)
							setTimeout(() => Router.push('/'), 1000)
						} else {
							setMessage(res.data.msg)
							setMsgType('danger')
						}
					})
					.catch(error => {
						setSubmitting(false)
						setMsgType('danger')
						if (error.response) {
							// Request made and server responded
							setMessage(error.response.data.msg)
							generateCaptcha()
							// console.log(error.response.data.msg);
							// console.log(error.response.status);
							// console.log(error.response.headers);
						} else if (error.request) {
							// The request was made but no response was received
							setMessage("Error Connecting to Backend")
						} else {
							// Something happened in setting up the request that triggered an Error
							setMessage(error.message)
						}
					})
			} else {
				setSubmitting(false)
				setMessage('CAPTCHA not valid, try again!')
				setMsgType('danger')
				generateCaptcha()
			}
		}

		return () => setSubmitting(false)
	}, [submitting])

	return (
		<Wrapper title="Login">
			<section className="section">
				<div className="container">
					<div className="row justify-content-center" style={{ minHeight: "100vh" }}>
						<div className="col-12 col-sm-8 col-md-6 col-lg-6 col-xl-4 align-self-center">
							<div className="login-brand">
								<img className="img-fluid" src="/img/bgr/bgr_logo.png" alt="logo" />
							</div>

							<div className="card card-primary">
								<div className="card-header">
									<h4>Login CATALINA BGR</h4>
								</div>

								{msgType &&
									<div className={`alert alert-dismissible alert-${msgType}`}>
										<div className="alert-body">
											<button className="close" type="button" onClick={() => {
												setMessage(null)
												setMsgType(null)
											}}>
												<span>×</span>
											</button>
											{message}
										</div>
									</div>
								}

								<div className="card-body">
									{loading &&
										<SkeletonTheme color="#EBEBEB" highlightColor="#E3E3E3">
											<Skeleton count={4} width="100%" height={30} className="mb-4" />
										</SkeletonTheme>
									}
									{!loading &&
										<form id="login_form" onSubmit={submitForm} className="needs-validation" noValidate="">
											<div className="form-group">
												<label htmlFor="email">Email</label>
												<input id="email" type="email" className="form-control" name="email" tabIndex="1" required autoFocus value={email} onChange={e => setEmail(e.target.value)} />
											</div>

											<div className="form-group">
												<div className="d-block">
													<label htmlFor="password" className="control-label">Password</label>
												</div>
												<div className="input-group">
													<input id="password" type={showPassword ? "text" : "password"} className="form-control" name="password" tabIndex="2" required value={password} onChange={e => setPassword(e.target.value)} />
													<div className="input-group-append">
														<button className="btn btn-primary" type="button" onClick={() => setShowPassword(prevState => !prevState)}>{showPassword ? "Hide" : "Show"}</button>
													</div>
												</div>
											</div>

											<div className="form-group">
												<div className="d-block">
													<label htmlFor="captcha_words" className="control-label">CAPTCHA</label>
												</div>
												<div className="row mb-1">
													<div className="col-md-10">
														{!captchaImage &&
															<div className="d-flex justify-content-center">
																<div className="spinner-border" role="status">
																	<span className="sr-only">Loading...</span>
																</div>
															</div>}
														{captchaImage && captchaImage !== 'none' &&
															<img className="img-fluid" src={`${process.env.captchaUrl}/${captchaImage}`} alt="Captcha Admin" style={{
																width: "300px",
																height: "50px",
																border: 0
															}} />}
													</div>
													<div className="col-md-2 center my-auto">
														<FontAwesomeIcon icon={faRedo} size="lg" onClick={refreshCaptcha} style={{ cursor: "pointer" }} />
													</div>
												</div>
												<input className="form-control" tabIndex="3" type="text" placeholder="CAPTCHA" name="captcha_words" id="captcha_words" maxLength="5" value={captcha} onChange={e => setCaptcha(e.target.value.toUpperCase())} required />
											</div>

											<div className="form-group">
												<button type="submit" className="btn btn-primary btn-lg btn-block" tabIndex="4">
													{submitting ? (
														<div className="d-flex justify-content-center">
															<div className="spinner-border" role="status">
																<span className="sr-only">Loading...</span>
															</div>
														</div>
													) : "Login"}
												</button>
											</div>
										</form>
									}
								</div>
							</div>
							<div className="simple-footer">
								Copyright &copy; 2020 <div className="bullet"></div> <strong>Powered By <a href="https://bgrlogistics.id">BGR Access.</a></strong> All rights reserved.
							</div>
						</div>
					</div>
				</div>
			</section>

			<style jsx global>{`
				body {
				background-color: #f5f5f5;
				}
			`}</style>
		</Wrapper>
	)
}

Login.getInitialProps = ({ query }) => ({ query: query })

export default Login
