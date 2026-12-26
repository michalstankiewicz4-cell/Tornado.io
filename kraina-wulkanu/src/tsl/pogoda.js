/* TSL: przeniesione z wersji WebGL 2 */
import { struct, Fn, vec2, fract, step, vec3, float, length, ivec2, If, vec4, min, max, Loop, dot, exp, add, mul, mix, sub, sqrt, select, abs, bool, Break, clamp, smoothstep, Continue, atan, pow, floor, mod, div, sin, log2 } from 'three/tsl';
import { uJt, uVs, uHi, uBs, uTan, lind, uDe_f, uRes, uCh, uMg, uGr, uWn, uZo, uRc, uO, uKs, uJo, uJw, uOv, uCy, uCg, uCq, uCb, uWa0, uWb0, uWc0, uWe0, uWa1, uWb1, uWc1, uWe1, uWa2, uWb2, uWc2, uWe2, uBo, uPix, uD_l, uWv, uLk, uWd, uPo, uPV, uCr_s, uCp_s, uHz, uHh, uOp, uOt, uTm, uNa, uFr, uNs } from '../dane.js';
import { ign, h2 } from './szum.js';
import { sunSh } from './swiatlo.js';
import { jaS, jaM } from './jaskinia.js';
import { phM, sunT, irr0, RE, sph, irr, air } from './atmosfera.js';
import { cW, mgl, chD } from './chmury.js';
import { wM } from './wiry.js';
import { zbM } from './masy.js';
import { zorza } from './zorza.js';
import { hgt } from './teren.js';
import { H } from './kafelki.js';




export const Ch = struct( {
	c: 'vec4',
	d: 'vec4'
}, 'Ch' );

export const chmF = /*@__PURE__*/ Fn( ( [ vUv, suv, fc ] ) => {

	const dr = vec2( fract( vec2( uJt.mul( 13.7 ), uJt.mul( 29.3 ).add( .37 ) ) ).sub( .5 ).div( uVs ).mul( step( .001, uHi ) ) ).toVar();
	const c = vec3( uBs.mul( vec3( vUv.add( dr ).mul( 2. ).sub( 1. ).mul( uTan ), - 1. ) ) ).toVar();
	const cl = float( length( c ) ).toVar();
	const d = vec3( c.div( cl ) ).toVar();
	const dv = float( lind( uDe_f( ivec2( suv.mul( uRes ) ), 0 ).r ) ).toVar();
	const ds = float( 1e6 ).toVar();

	If( dv.lessThan( 2.4e5 ), () => {

		ds.assign( dv.mul( cl ) );

	} );

	const r_ = Ch().toVar();
	r_.get( 'c' ).assign( vec4( 0. ) );
	r_.get( 'd' ).assign( vec4( ds, 0., 0., 1. ) );

	If( uCh.x.lessThanEqual( .01 ).and( uMg.x.lessThanEqual( 0. ) ).and( uGr.w.lessThanEqual( 0. ) ).and( uWn.x.lessThanEqual( 0. ) ).and( uZo.x.lessThanEqual( .002 ) ).and( uRc.x.lessThan( - .5 ) ), () => {

		return r_;

	} );

	r_.get( 'd' ).assign( vec4( ds, 0., 1., 0. ) );
	const V = float( 1. ).toVar(), Wj = float( 0. ).toVar();

	If( uGr.x.greaterThan( 0. ), () => {

		const a = float( 0. ).toVar(), b = float( 0. ).toVar();
		const jg = float( fract( ign( fc.add( vec2( 37., 17. ) ) ).add( uJt ) ) ).toVar();
		const mx = float( min( ds, 46000. ) ).toVar();

		If( d.z.greaterThan( .01 ), () => {

			mx.assign( min( mx, max( uCh.z.sub( uO.z ).div( d.z ), 400. ) ) );

		} );

		Loop( 20, ( { i } ) => {

			const x0 = float( float( i ).add( jg ).div( 20. ) ).toVar();
			const t = float( mx.mul( x0 ).mul( x0 ) ).toVar();
			const p = vec3( uO.add( d.mul( t ) ) ).toVar();
			const z = float( p.z.add( dot( d.xy, d.xy ).mul( t ).mul( t ).div( 12742000. ) ) ).toVar();
			const w = float( x0.add( .02 ).mul( exp( max( z.sub( 700. ), 0. ).negate().div( 1700. ) ) ).mul( exp( t.negate().div( 34000. ) ) ) ).toVar();
			a.addAssign( w.mul( sunSh( vec3( p.xy, z.add( 5. ) ) ) ) );
			b.addAssign( w );

		} );

		V.assign( a.div( max( b, 1e-5 ) ) );

	} );

	If( uGr.w.greaterThan( 0. ).and( uKs.z.greaterThan( .02 ) ), () => {

		const mx = float( min( ds, 75. ) ).toVar();
		const jg = float( fract( ign( fc.add( vec2( 11., 53. ) ) ).add( uJt ) ) ).toVar();

		Loop( 14, ( { i } ) => {

			const t = float( mx.mul( float( i ).add( jg ) ).div( 14. ) ).toVar();
			const p = vec3( uO.add( d.mul( t ) ) ).toVar();

			If( jaS( p ).lessThan( - .2 ), () => {

				Wj.addAssign( jaM( p, uKs, 120., 30. ) );

			} );

		} );

		Wj.mulAssign( mx.div( 14. ).mul( .0062 ).mul( add( .10, mul( .34, min( phM( dot( d, uKs ) ), 2.5 ) ) ) ).mul( uGr.w ).mul( sunSh( vec3( uO.xy, uJo.z.add( uJw.z ).add( 12. ) ) ) ) );

	} );

	const jt = float( fract( ign( fc ).add( uJt ) ) ).toVar(), mu = float( dot( d, uKs ) ).toVar(), T = float( 1. ).toVar(), wd = float( 0. ).toVar(), ws = float( 0. ).toVar();
	const L = vec3( 0. ).toVar(), E = vec3( sunT( 4600. ) ).toVar(), Ek = vec3( irr0( 4000. ).add( vec3( .010, .015, .023 ) ) ).toVar();
	E.assign( mix( E, vec3( dot( E, vec3( .35, .45, .20 ) ) ), .22 ) );
	Ek.assign( mix( Ek, vec3( dot( Ek, vec3( .3, .4, .3 ) ) ).mul( vec3( .98, 1., 1.04 ) ).add( E.mul( max( uKs.z, 0. ) ).mul( .16 ) ), mul( .75, uOv ) ) );
	const pm = float( min( phM( mu ), 3. ) ).toVar();
	const p1 = float( add( .13, mul( .30, pm ) ).add( mul( .05, max( mu.negate(), 0. ) ) ) ).toVar();
	const o = vec3( 0., 0., add( 1., uO.z.mul( 1e-3 ).div( RE ) ) ).toVar();
	const b = vec2( sph( o, d, add( 1., uCh.z.mul( 1e-3 ).div( RE ) ) ).mul( RE.mul( 1e3 ) ) ).toVar(), g = vec2( sph( o, d, add( 1., uCh.w.mul( 1e-3 ).div( RE ) ) ).mul( RE.mul( 1e3 ) ) ).toVar();
	const fa = float( 150. ).toVar(), fb_ = float( 1500. ).toVar();

	If( uO.z.greaterThan( uCh.z.sub( 150. ) ).and( uO.z.lessThan( uCh.w ) ), () => {

		fa.assign( 600. );
		fb_.assign( 12000. );

	} );

	const n = float( 0. ).toVar(), f = float( 0. ).toVar();

	If( uCh.x.greaterThan( .01 ), () => {

		If( uO.z.lessThan( uCh.z ), () => {

			n.assign( b.y );
			f.assign( g.y );

		} ).ElseIf( uO.z.lessThan( uCh.w ), () => {

			n.assign( 0. );
			f.assign( g.y );

			If( b.x.greaterThan( 0. ).and( b.x.lessThan( 1e8 ) ), () => {

				f.assign( min( f, b.x ) );

			} );

		} ).ElseIf( g.x.greaterThan( 0. ).and( g.x.lessThan( 1e8 ) ), () => {

			n.assign( g.x );
			f.assign( g.y );

			If( b.x.greaterThan( 0. ).and( b.x.lessThan( 1e8 ) ), () => {

				f.assign( b.x );

			} );

		} );

	} );

	f.assign( min( min( f, ds ), mix( 1.5e5, 3.8e5, step( .5, uCy.w ) ) ) );

	If( uCg.w.greaterThan( .02 ).and( uCq.z.lessThan( .03 ) ).and( uCg.x.add( uCg.y ).add( uCg.z ).lessThan( .03 ) ), () => {

		const m = vec2( uCb.xy.add( cW.mul( 11000. ) ).sub( uO.xy ) ).toVar();
		const lx = float( max( length( d.xy ), 1e-4 ) ).toVar(), al = float( dot( m, d.xy ).div( lx ) ).toVar(), q = float( sub( 33000. * 33000., dot( m, m ) ).add( al.mul( al ) ) ).toVar();

		If( q.lessThanEqual( 0. ), () => {

			f.assign( 0. );

		} ).Else( () => {

			const s = float( sqrt( q ) ).toVar();
			n.assign( max( n, al.sub( s ).div( lx ) ) );
			f.assign( min( f, al.add( s ).div( lx ) ) );
			fa.assign( - 2. );
			fb_.assign( - 1. );

		} );

	} );

	const mn = float( 0. ).toVar(), mf = float( 0. ).toVar();

	If( uMg.x.greaterThan( 0. ), () => {

		const q = float( uMg.y.sub( uO.z ).div( select( abs( d.z ).lessThan( 1e-4 ), 1e-4, d.z ) ) ).toVar();

		If( uO.z.lessThan( uMg.y ), () => {

			mf.assign( select( d.z.greaterThan( 0. ), q, ds ) );

		} ).ElseIf( d.z.lessThan( 0. ), () => {

			mn.assign( q );
			mf.assign( ds );

		} );

		mf.assign( min( min( mf, ds ), 6e4 ) );

	} );

	const wa_ = float( 0. ).toVar();

	Loop( { start: 0, end: 2, name: 'j' }, ( { j } ) => {

		const mg = bool( j.equal( 0 ).equal( uO.z.lessThan( uCh.z ) ) ).toVar();

		If( mg.and( uWn.x.greaterThan( 0. ) ), () => {

			If( true, () => {

				const q = wM( d, ds, jt, uWa0, uWb0, uWc0, uWe0 ).toVar();
				L.addAssign( T.mul( q.get( 'c' ).rgb ) );
				wd.addAssign( T.mul( q.get( 'c' ).a ).mul( q.get( 't' ) ) );
				ws.addAssign( T.mul( q.get( 'c' ).a ) );
				T.mulAssign( sub( 1., q.get( 'c' ).a ) );

			} );

			If( true, () => {

				const q = wM( d, ds, jt, uWa1, uWb1, uWc1, uWe1 ).toVar();
				L.addAssign( T.mul( q.get( 'c' ).rgb ) );
				wd.addAssign( T.mul( q.get( 'c' ).a ).mul( q.get( 't' ) ) );
				ws.addAssign( T.mul( q.get( 'c' ).a ) );
				T.mulAssign( sub( 1., q.get( 'c' ).a ) );

			} );

			If( true, () => {

				const q = wM( d, ds, jt, uWa2, uWb2, uWc2, uWe2 ).toVar();
				L.addAssign( T.mul( q.get( 'c' ).rgb ) );
				wd.addAssign( T.mul( q.get( 'c' ).a ).mul( q.get( 't' ) ) );
				ws.addAssign( T.mul( q.get( 'c' ).a ) );
				T.mulAssign( sub( 1., q.get( 'c' ).a ) );

			} );

			wa_.assign( sub( 1., T ) );

		} );

		If( mg.and( uRc.x.greaterThan( - .5 ) ), () => {

			const q = zbM( d, ds, jt ).toVar();
			L.addAssign( T.mul( q.get( 'c' ).rgb ) );
			wd.addAssign( T.mul( q.get( 'c' ).a ).mul( q.get( 't' ) ) );
			ws.addAssign( T.mul( q.get( 'c' ).a ) );
			T.mulAssign( sub( 1., q.get( 'c' ).a ) );
			wa_.assign( sub( 1., T ) );

		} );

		If( mg.and( mf.greaterThan( mn ) ), () => {

			const al = vec3( mix( vec3( .93, .95, .97 ), vec3( .86, .53, .27 ), uMg.w ) ).toVar(), Eg = vec3( sunT( 1400. ).mul( sub( 1., mul( .85, uOv ) ) ) ).toVar(), Ig = vec3( irr( 1200. ) ).toVar();

			Loop( { start: 0, end: 30, name: 'k' }, ( { k } ) => {

				If( T.lessThan( .02 ), () => {

					Break();

				} );

				const x0 = float( float( k ).div( 30. ) ).toVar(), x1 = float( float( k.add( 1 ) ).div( 30. ) ).toVar();
				const t = float( mn.add( mf.sub( mn ).mul( mix( x0.mul( x0 ), x1.mul( x1 ), jt ) ) ) ).toVar(), dt = float( mf.sub( mn ).mul( x1.mul( x1 ).sub( x0.mul( x0 ) ) ) ).toVar();
				const p = vec3( uO.add( d.mul( t ) ) ).toVar();
				const z = float( p.z.add( dot( d.xy, d.xy ).mul( t ).mul( t ).div( 12742000. ) ) ).toVar();
				const s = float( mgl( p, z ) ).toVar();

				If( s.greaterThan( .002 ), () => {

					const tau = float( uMg.y.sub( z ).mul( uMg.x ).mul( .55 ).div( max( uKs.z, .12 ) ) ).toVar();
					const sh = float( 0. ).toVar();

					If( uKs.z.greaterThan( 0. ), () => {

						sh.assign( sunSh( vec3( p.xy, z.add( 4. ) ) ) );

					} );

					const S = vec3( al.mul( Eg.mul( sh ).mul( exp( tau.negate() ).mul( add( .08, mul( .26, pm ) ) ).add( mul( .075, exp( tau.negate().mul( .2 ) ) ) ) ).add( Ig.mul( .27 ).mul( mix( 1., .45, clamp( tau.mul( .12 ), 0., 1. ) ) ) ).add( vec3( .0022, .003, .0044 ) ) ) ).toVar();

					If( uBo.w.greaterThan( 0. ), () => {

						const gb = float( length( p.sub( uBo.xyz ) ) ).toVar();
						S.addAssign( vec3( .5, .6, 1. ).mul( uBo.w ).mul( exp( gb.negate().div( 2600. ) ) ).mul( .6 ) );

					} );

					const tr = float( exp( s.negate().mul( uMg.x ).mul( dt ) ) ).toVar();
					L.addAssign( T.mul( S ).mul( sub( 1., tr ) ) );
					const w = float( T.mul( sub( 1., tr ) ) ).toVar();
					wd.addAssign( w.mul( t ) );
					ws.addAssign( w );
					T.mulAssign( tr );

				} );

			} );

		} );

		If( mg.not().and( f.greaterThan( n ) ), () => {

			const dq_ = float( .020 ).toVar();

			If( uCq.w.greaterThan( .5 ), () => {

				dq_.assign( .014 );

			} );

			If( uCg.w.greaterThan( .5 ), () => {

				dq_.assign( .0075 );

			} );

			const t = float( n.add( max( 55., n.mul( dq_ ) ).mul( jt ) ) ).toVar();
			const pd = float( 0. ).toVar(), fn = float( 0. ).toVar();

			Loop( { start: 0, end: 124, name: 'k' }, () => {

				If( t.greaterThanEqual( f ).or( T.lessThan( .02 ) ), () => {

					Break();

				} );

				const dt = float( clamp( t.mul( dq_ ), 55., 1500. ) ).toVar();
				const p = vec3( uO.add( d.mul( t ) ) ).toVar();
				const z = float( p.z.add( dot( d.xy, d.xy ).mul( t ).mul( t ).div( 12742000. ) ) ).toVar();
				const det = float( sub( 1., smoothstep( 9., 38., t.mul( uPix ) ) ) ).toVar();
				const s = float( chD( p, z, det ).mul( smoothstep( fa, fb_, t ) ) ).toVar();

				If( s.greaterThan( .004 ).and( fn.lessThanEqual( 0. ) ).and( pd.greaterThan( 0. ) ), () => {

					t.subAssign( pd.mul( .8 ) );
					pd.assign( 0. );
					fn.assign( 7. );
					Continue();

				} );

				If( s.greaterThan( .004 ), () => {

					fn.assign( 7. );
					const ta = float( 0. ).toVar();

					If( uKs.z.greaterThan( - .05 ), () => {

						const a_ = float( 110. ).toVar(), b_ = float( 150. ).toVar(), c_ = float( det ).toVar();

						Loop( 4, () => {

							const u = vec3( uKs.mul( a_ ) ).toVar();
							ta.addAssign( chD( p.add( u ), z.add( u.z ), c_ ).mul( b_ ) );
							a_.mulAssign( 2.5 );
							b_.mulAssign( 1.95 );
							c_.assign( 0. );

						} );

					} );

					ta.mulAssign( .0135 );
					const h = float( clamp( z.sub( uCh.z ).div( uCh.w.sub( uCh.z ) ), 0., 1. ) ).toVar();
					const far = float( smoothstep( 1.5e5, 7e4, t ) ).toVar();

					If( uCy.w.greaterThan( .5 ), () => {

						far.assign( smoothstep( 3.8e5, 2.4e5, t ) );

					} );

					const S = vec3( E.mul( exp( ta.negate() ).mul( p1 ).mul( sub( 1., mul( .45, exp( ta.negate().mul( 2. ).sub( s.mul( 2. ) ) ) ) ) ).add( mul( .105, exp( ta.negate().mul( .20 ) ) ) ) ).add( Ek.mul( mix( .13, .34, h ) ).mul( mix( 1., .62, uOv.mul( sub( 1., h ) ) ) ).mul( add( .55, mul( .9, uD_l( p.xy.sub( uWv ).div( 9000. ).add( .4 ), 6., 0. ).r ) ) ) ) ).toVar();
					const gl = vec3( p.sub( vec3( 10000., 9000., 3300. ) ) ).toVar();
					S.addAssign( vec3( 1., .22, .035 ).mul( uLk ).mul( .10 ).div( add( 1., dot( gl, gl ).div( 3.2e6 ) ) ).mul( sub( 1., mul( .6, h ) ) ) );

					If( uBo.w.greaterThan( 0. ), () => {

						const gb = float( length( p.sub( uBo.xyz ) ) ).toVar();
						S.addAssign( vec3( .55, .64, 1. ).mul( uBo.w ).mul( exp( gb.negate().div( 900. ) ).mul( 2.2 ).add( exp( gb.negate().div( 4200. ) ).mul( .35 ) ) ) );

					} );

					const tr = float( exp( s.negate().mul( .0135 ).mul( dt ).mul( far ) ) ).toVar();
					L.addAssign( T.mul( S ).mul( sub( 1., tr ) ) );
					const w = float( T.mul( sub( 1., tr ) ) ).toVar();
					wd.addAssign( w.mul( t ) );
					ws.addAssign( w );
					T.mulAssign( tr );

				} ).ElseIf( fn.greaterThan( 0. ), () => {

					fn.subAssign( 1. );

				} ).Else( () => {

					dt.mulAssign( 1.6 );
					pd.assign( dt );

				} );

				t.addAssign( dt );

			} );

		} );

	} );

	If( uZo.x.greaterThan( .002 ).and( ds.greaterThan( 9e5 ) ).and( T.greaterThan( .02 ) ), () => {

		L.addAssign( T.mul( zorza( d, jt, 30 ) ) );

	} );

	const A = float( sub( 1., T ) ).toVar();

	If( T.lessThan( .03 ), () => {

		A.assign( 1. );

	} );

	const q0 = vec4( L, A ).toVar();
	const D = float( min( f, ds ) ).toVar();

	If( ws.greaterThan( 0. ), () => {

		D.assign( wd.div( ws ) );

	} );

	const q1 = vec4( ds, D, 0., 1. ).toVar();

	// historia: czytana bez drgania promienia i cofnieta o droge chmur z wiatrem; puste promienie na brzegu chmury tez z niej korzystaja

	If( uHi.greaterThan( 0. ), () => {

		const c0 = vec3( uBs.mul( vec3( vUv.mul( 2. ).sub( 1. ).mul( uTan ), - 1. ) ) ).toVar(), d0 = vec3( c0.div( length( c0 ) ) ).toVar();
		const Dg = float( D ).toVar();

		If( ws.lessThanEqual( 0. ), () => {

			Dg.assign( min( ds, max( n.mul( 1.25 ), 4000. ) ) );

		} );

		const h = vec4( 0. ).toVar(), gg = vec4( 0. ).toVar();
		const ok = float( 0. ).toVar();

		Loop( { start: 0, end: 2, name: 'k' }, () => {

			const wf = float( mul( 1.06, sub( 1., max( uCg.z, uCg.w ) ) ) ).toVar();

			If( uO.z.add( d0.z.mul( Dg ) ).lessThan( uMg.y ).and( uMg.x.greaterThan( 0. ) ), () => {

				wf.assign( mix( 1., 7., uMg.w ) );

			} );

			const p = vec3( uO.add( d0.mul( Dg ) ).sub( vec3( uWd.mul( wf ), 0. ) ).sub( uPo ) ).toVar();
			const q = vec4( uPV.mul( vec4( p, 1. ) ) ).toVar();
			const u = vec2( q.xy.div( max( q.w, 1e-3 ) ).mul( .5 ).add( .5 ) ).toVar();
			ok.assign( 0. );

			If( q.w.greaterThan( 0. ).and( u.x.greaterThan( 0. ) ).and( u.x.lessThan( 1. ) ).and( u.y.greaterThan( 0. ) ).and( u.y.lessThan( 1. ) ), () => {

				h.assign( uCr_s( vec2( u.x, sub( 1., u.y ) ) ) );
				gg.assign( uCp_s( vec2( u.x, sub( 1., u.y ) ) ) );
				ok.assign( 1. );

			} );

			If( ws.lessThanEqual( 0. ).and( ok.greaterThan( .5 ) ).and( h.a.greaterThan( .002 ) ), () => {

				Dg.assign( clamp( gg.g, 50., ds ) );

			} );

		} );

		If( abs( gg.r.sub( ds ) ).greaterThan( ds.mul( .1 ).add( 50. ) ), () => {

			ok.assign( 0. );

		} );

		If( ws.greaterThan( 0. ).and( h.a.greaterThan( .002 ) ), () => {

			ok.mulAssign( smoothstep( 1.6, .6, abs( gg.g.sub( Dg ) ).div( Dg ) ) );

		} );

		ok.mulAssign( sub( 1., mul( .6, min( uBo.w, 1. ) ) ) );
		const hw = float( uHi.mul( 1.09 ).mul( ok ).mul( sub( 1., mul( .55, wa_ ) ) ) ).toVar();
		q0.assign( mix( q0, h, hw ) );
		V.assign( mix( V, gg.b, hw ) );
		Wj.assign( mix( Wj, gg.a, hw ) );

		If( h.a.greaterThan( .002 ), () => {

			D.assign( mix( Dg, gg.g, hw ) );

		} );

		q1.assign( vec4( ds, D, 0., 1. ) );

	} );

	r_.get( 'c' ).assign( max( q0, vec4( 0. ) ) );
	r_.get( 'd' ).assign( vec4( q1.r, q1.g, V, Wj ) );

	return r_;

}, { vUv: 'vec2', suv: 'vec2', fc: 'vec2', return: 'Ch' } );

/* zamglenie rosnace ku ziemi: deszcz, snieg, pyl; rgb = swiatlo, a = przepuszczalnosc */

export const hz = /*@__PURE__*/ Fn( ( [ d, s ] ) => {

	If( uHz.w.lessThanEqual( 0. ), () => {

		return vec4( 0., 0., 0., 1. );

	} );

	const a = float( uHz.w.mul( exp( max( uO.z.sub( 750. ), 0. ).negate().div( uHh ) ) ) ).toVar();
	const k = float( clamp( d.z.mul( s ).div( uHh ), - 22., 60. ) ).toVar();
	const q = float( 1. ).toVar();

	If( abs( k ).greaterThan( .001 ), () => {

		q.assign( sub( 1., exp( k.negate() ) ).div( k ) );

	} );

	const tr = float( exp( min( a.mul( s ).mul( q ), 40. ).negate() ) ).toVar();
	const C = vec3( uHz.rgb.mul( irr( 1200. ).mul( .27 ).add( sunT( 1500. ).mul( sub( 1., mul( .93, uOv ) ) ).mul( add( .055, mul( .20, min( phM( dot( d, uKs ) ), 2. ) ) ) ) ).add( vec3( .0016, .0022, .0034 ) ) ) ).toVar();

	If( uBo.w.greaterThan( 0. ), () => {

		C.addAssign( vec3( .5, .6, 1. ).mul( uBo.w ).mul( .05 ) );

	} );

	return vec4( C.mul( sub( 1., tr ) ), tr );

}, { d: 'vec3', s: 'float', return: 'vec4' } );

/* krople i platki: walce wokol kamery, kazdy z wlasna predkoscia katowa */

export const opad = /*@__PURE__*/ Fn( ( [ col_immutable, d, ds ] ) => {

	const col = vec3( col_immutable ).toVar();
	const sm = float( uOp.x.add( uOp.y ).add( uGr.z ) ).toVar();

	If( sm.lessThan( .01 ), () => {

		return col;

	} );

	const gr_ = float( 0. ).toVar();
	const hr = float( max( length( d.xy ), .02 ) ).toVar(), el = float( d.z.div( hr ) ).toVar(), th = float( atan( d.y, d.x ) ).toVar(), fd = float( smoothstep( .985, .80, abs( d.z ) ) ).toVar();
	const am = vec3( irr( uO.z ).mul( .31 ).add( sunT( uO.z ).mul( .05 ).mul( sub( 1., uOv ) ) ).add( vec3( .0025, .0035, .005 ) ) ).toVar();

	If( uBo.w.greaterThan( 0. ), () => {

		am.addAssign( vec3( .5, .6, 1. ).mul( uBo.w ).mul( .25 ) );

	} );

	const a = float( 0. ).toVar(), s = float( 0. ).toVar();

	Loop( 6, ( { i } ) => {

		const fi = float( i ).toVar();
		const R = float( mul( 1.8, pow( 2., fi ) ) ).toVar();

		If( R.div( hr ).greaterThan( ds ), () => {

			Continue();

		} );

		If( uOp.x.greaterThan( .01 ), () => {

			const N = float( floor( mul( 52., pow( 1.62, fi ) ) ) ).toVar(), ch = float( mul( 1.25, pow( .66, fi ) ) ).toVar();
			const x = float( th.add( uOt.x.mul( el ) ).div( 6.2831853 ).mul( N ) ).toVar();
			const cx = float( mod( floor( x ), N ) ).toVar();
			const y = float( el.add( uTm.mul( 9.5 ).div( R ) ).div( ch ).add( h2( vec2( cx, fi.mul( 7. ).add( 1. ) ) ).mul( 31. ) ) ).toVar();
			const cy = float( floor( y ) ).toVar();
			const h = float( h2( vec2( cx.add( fi.mul( 131. ) ), mod( cy, 509. ) ) ) ).toVar();

			If( h.lessThan( uOp.x.mul( .60 ) ), () => {

				const w = float( max( .0011, uPix.mul( .75 ) ).div( 6.2831853 ).mul( N ) ).toVar();
				const dx = float( abs( fract( x ).sub( .5 ).sub( fract( h.mul( 91.7 ) ).sub( .5 ).mul( .7 ) ) ) ).toVar();
				const ln = float( clamp( div( .55, R ).add( .012 ).div( ch ), .05, .9 ) ).toVar(), fy = float( fract( y ) ).toVar();
				a.addAssign( smoothstep( w, w.mul( .2 ), dx ).mul( smoothstep( 0., ln.mul( .35 ), fy ) ).mul( smoothstep( ln, ln.mul( .6 ), fy ) ).mul( min( div( .0011, max( uPix.mul( .75 ), .0004 ) ).add( .35 ), 1. ) ).mul( add( .55, mul( .45, fract( h.mul( 37. ) ) ) ) ) );

			} );

		} );

		If( uOp.y.greaterThan( .01 ), () => {

			const N = float( floor( mul( 40., pow( 1.62, fi ) ) ) ).toVar(), ch = float( div( 6.2831853, N ) ).toVar();
			const sw = float( mul( .35, sin( uTm.mul( 1.1 ).add( fi.mul( 2. ) ).add( el.mul( 3. ) ) ) ).div( R ) ).toVar();
			const x = float( th.add( uOt.y.mul( el ) ).add( sw ).div( 6.2831853 ).mul( N ).add( uTm.mul( uOt.x ).mul( 1.6 ).div( R ).div( ch ) ) ).toVar();
			const cx = float( mod( floor( x ), N ) ).toVar();
			const y = float( el.add( uTm.mul( 1.35 ).div( R ) ).div( ch ).add( h2( vec2( cx, fi.mul( 5. ).add( 3. ) ) ).mul( 23. ) ) ).toVar();
			const cy = float( floor( y ) ).toVar();
			const h = float( h2( vec2( cx.add( fi.mul( 77. ) ), mod( cy, 509. ) ) ) ).toVar();

			If( h.lessThan( uOp.y.mul( sub( .62, mul( .05, fi ) ) ) ), () => {

				const e = vec2( vec2( fract( x ), fract( y ) ).sub( .5 ).sub( vec2( fract( h.mul( 91.7 ) ), fract( h.mul( 37.3 ) ) ).sub( .5 ).mul( .6 ) ) ).toVar();
				const rr = float( max( div( .010, R ).add( .0009 ), uPix.mul( .9 ) ).div( ch ) ).toVar();
				s.addAssign( smoothstep( rr, rr.mul( .25 ), length( e ) ).mul( min( div( .010, R ).add( .0009 ).div( uPix.mul( .9 ) ).add( .12 ), 1. ) ).mul( add( .35, mul( .65, fract( h.mul( 53.1 ) ) ) ) ) );

			} );

		} );

	} );

	If( uGr.z.greaterThan( .01 ), () => {

		Loop( 5, ( { i } ) => {

			const fi = float( i ).toVar();
			const R = float( mul( 1.6, pow( 2.1, fi ) ) ).toVar();

			If( R.div( hr ).greaterThan( ds ), () => {

				Continue();

			} );

			const N = float( floor( mul( 34., pow( 1.75, fi ) ) ) ).toVar(), ch = float( mul( 1.9, pow( .60, fi ) ) ).toVar();
			const x = float( th.add( uOt.x.mul( .6 ).mul( el ) ).div( 6.2831853 ).mul( N ) ).toVar();
			const cx = float( mod( floor( x ), N ) ).toVar();
			const y = float( el.add( uTm.mul( 17. ).div( R ) ).div( ch ).add( h2( vec2( cx, fi.mul( 11. ).add( 5. ) ) ).mul( 29. ) ) ).toVar();
			const cy = float( floor( y ) ).toVar();
			const h = float( h2( vec2( cx.add( fi.mul( 211. ) ), mod( cy, 509. ) ) ) ).toVar();

			If( h.lessThan( uGr.z.mul( .42 ) ), () => {

				const w = float( max( div( .0075, R ), uPix.mul( .8 ) ).div( 6.2831853 ).mul( N ) ).toVar();
				const dx = float( abs( fract( x ).sub( .5 ).sub( fract( h.mul( 91.7 ) ).sub( .5 ).mul( .6 ) ) ) ).toVar();
				const ln = float( clamp( div( .17, R ).add( .010 ).div( ch ), .03, .8 ) ).toVar(), fy = float( fract( y ) ).toVar();
				gr_.addAssign( smoothstep( w, w.mul( .4 ), dx ).mul( smoothstep( 0., ln.mul( .3 ), fy ) ).mul( smoothstep( ln, ln.mul( .7 ), fy ) ).mul( min( div( .0075, R ).div( uPix.mul( .8 ) ).add( .25 ), 1. ) ) );

			} );

		} );

	} );

	col.assign( mix( col, am.mul( 1.55 ), clamp( a.mul( .30 ).mul( fd ), 0., .6 ) ) );
	col.assign( mix( col, am.mul( 2.6 ), clamp( gr_.mul( .62 ).mul( fd ), 0., .85 ) ) );

	return mix( col, am.mul( 2.5 ), clamp( s.mul( .85 ).mul( fd ), 0., .95 ) );

}, { col: 'vec3', d: 'vec3', ds: 'float', return: 'vec3' } );

export const naloz = /*@__PURE__*/ Fn( ( [ col, d, v, D, jt ] ) => {

	If( v.a.lessThanEqual( .001 ).and( v.g.lessThanEqual( 1e-6 ) ), () => {

		return col;

	} );

	const a3 = air( d, D, 8, jt ).toVar();
	const h = vec4( hz( d, D ) ).toVar();

	return col.mul( sub( 1., v.a ) ).add( v.rgb.mul( a3.get( 'T' ) ).add( a3.get( 'L' ).mul( v.a ).mul( mix( 1., .5, uOv ) ) ).mul( h.a ) ).add( h.rgb.mul( v.a ) );

}, { col: 'vec3', d: 'vec3', v: 'vec4', D: 'float', jt: 'float', return: 'vec3' } );

/* f: ile metrów w poprzek wiatru zajmuje piksel */

export const naS = /*@__PURE__*/ Fn( ( [ q, f ] ) => {

	return uD_l( vec2( q.x.div( 96. ), q.y.div( 13.5 ) ), 6., max( log2( f.mul( 38. ) ), 0. ) ).r.mul( .55 ).add( uD_l( vec2( q.x.div( 36. ).add( .37 ), q.y.div( 4.32 ) ), 6., max( log2( f.mul( 118. ) ), 0. ) ).r.mul( .45 ) );

}, { q: 'vec2', f: 'float', return: 'float' } );

export const nawiew = /*@__PURE__*/ Fn( ( [ col_immutable, d, ds ] ) => {

	const col = vec3( col_immutable ).toVar();
	const N = float( uNa.x ).toVar();

	If( N.lessThan( .01 ), () => {

		return vec4( col, 1. );

	} );

	const W = vec2( uFr.xy ).toVar(), Wp = vec2( uFr.y.negate(), uFr.x ).toVar();
	const du = float( d.x.mul( W.x ).add( d.y.mul( W.y ) ) ).toVar(), dc = float( d.x.mul( Wp.x ).add( d.y.mul( Wp.y ) ) ).toVar();
	const hc = float( uO.z.sub( hgt( uO.xy, 1. ) ) ).toVar();

	If( hc.greaterThan( 420. ).and( d.z.greaterThan( - .02 ) ), () => {

		return vec4( col, 1. );

	} );

	const me = float( min( ds, 7000. ) ).toVar();

	If( d.z.greaterThan( .002 ), () => {

		me.assign( min( me, add( 140., max( sub( 140., hc ), 0. ) ).div( d.z ) ) );

	} );

	const mu = float( dot( d, uKs ) ).toVar();
	const S = vec3( vec3( .95, .97, 1. ).mul( irr( 1200. ).mul( .29 ).add( sunT( 1500. ).mul( sub( 1., mul( .93, uOv ) ) ).mul( add( .060, mul( .21, min( phM( mu ), 2.4 ) ) ) ) ).add( vec3( .0016, .0022, .0034 ) ) ) ).toVar();

	If( uBo.w.greaterThan( 0. ), () => {

		S.addAssign( vec3( .5, .6, 1. ).mul( uBo.w ).mul( .05 ) );

	} );

	/* smugi przy samej ziemi */

	const T = float( 1. ).toVar();
	const he = float( 0. ).toVar();

	If( ds.lessThan( 9000. ), () => {

		const p = vec3( uO.add( d.mul( ds ) ) ).toVar();
		const l0 = float( clamp( log2( max( ds.mul( uPix ).mul( 2. ), 1. ).div( 12. ) ), 0., 3. ) ).toVar();
		he.assign( p.z.sub( hgt( p.xy, max( l0, 1. ) ) ) );

	} );

	const gr = float( smoothstep( 9000., 5000., ds ).mul( sub( 1., smoothstep( 5., 9., abs( he ) ) ) ) ).toVar();

	If( gr.greaterThan( 0. ), () => {

		const q = vec2( uNs.xy.add( vec2( du, dc ).mul( ds ) ) ).toVar();
		const gz = float( max( d.z.negate(), .05 ) ).toVar();
		const f = float( ds.mul( uPix ).mul( mix( 1., div( .6, gz ), abs( du ) ) ).mul( .8 ) ).toVar();
		const m = vec2( q.x.div( 240. ), q.y.div( 108. ) ).toVar();
		const o = float( uD_l( m, 6., 0. ).r ).toVar();
		const w = float( add( .45, mul( .85, smoothstep( .30, .70, uD_l( m.yx.mul( 2. ).add( .3 ), 6., 0. ).r ) ) ) ).toVar();
		const n = float( mix( smoothstep( .38, .70, naS( q.add( vec2( 0., mul( 7., o ) ) ), f ) ), .42, smoothstep( .5, 2.2, f ) ).mul( w ) ).toVar();
		const a = float( sub( 1., exp( N.negate().mul( n ).mul( div( .10, gz ).add( .22 ) ).mul( 1.25 ) ) ) ).toVar();
		a.mulAssign( gr.mul( smoothstep( 5000., 900., ds ) ) );
		T.mulAssign( sub( 1., min( a, .93 ) ) );

	} );

	/* zawiesina: po odcinkach, z dokładną całką wykładniczego spadku w każdym */

	const ta = float( 0. ).toVar(), t0 = float( 0. ).toVar(), h0 = float( hc ).toVar();
	const q0 = vec2( uNs.xy ).toVar();
	const n0 = float( naS( q0.mul( vec2( .5, .35 ) ), .01 ) ).toVar();

	Loop( { start: 1, end: 11, condition: '<=' }, ( { i } ) => {

		const x = float( float( i ).div( 11. ) ).toVar();
		const t = float( me.mul( x ).mul( x ) ).toVar();
		const p = vec3( uO.add( d.mul( t ) ) ).toVar();
		const h = float( p.z.sub( hgt( p.xy, clamp( log2( max( t, 1. ).div( 90. ) ), 1., 3. ) ) ) ).toVar();
		h.subAssign( gr.mul( he ).mul( t ).div( ds ) );
		h.assign( max( h, 0. ) );
		const q = vec2( uNs.xy.add( vec2( du, dc ).mul( t ) ) ).toVar();
		const n1 = float( naS( q.mul( vec2( .5, .35 ) ), t.mul( uPix ).mul( 2. ) ) ).toVar();
		const g = float( add( .35, mul( 1.3, smoothstep( .30, .72, mul( .5, n0.add( n1 ) ) ) ) ) ).toVar();
		const dt = float( t.sub( t0 ) ).toVar(), dh = float( h.sub( h0 ) ).toVar();
		const H = vec3( 1.1, 7., 36. ).toVar(), a = vec3( exp( vec3( h0 ).negate().div( H ) ) ).toVar(), b = vec3( exp( vec3( h ).negate().div( H ) ) ).toVar(), m = vec3( mul( .5, a.add( b ) ) ).toVar();

		If( abs( dh ).greaterThan( .03 ), () => {

			m.assign( a.sub( b ).mul( H ).div( dh ) );

		} );

		ta.addAssign( dt.mul( dot( m, vec3( .030, .0062, .0011 ) ) ).mul( g ) );
		t0.assign( t );
		h0.assign( h );
		n0.assign( n1 );

		If( ta.mul( N ).greaterThan( 6. ), () => {

			Break();

		} );

	} );

	T.mulAssign( exp( ta.negate().mul( N ) ) );
	col.assign( mix( S.mul( 1.05 ), col, T ) );

	/* ziarna obok kamery: walce, gdy patrzy się w poprzek wiatru, i ściany lecące z wiatrem, gdy wzdłuż */

	const hr = float( max( length( d.xy ), .05 ) ).toVar(), el = float( d.z.div( hr ) ).toVar(), cu = float( du.div( hr ) ).toVar(), cc = float( dc.div( hr ) ).toVar();
	const s = float( 0. ).toVar();

	If( hc.lessThan( 60. ), () => {

		const w1 = float( smoothstep( .20, .60, abs( cc ) ) ).toVar(), V = float( uNa.z ).toVar();

		Loop( 5, ( { i } ) => {

			const fi = float( i ).toVar();
			const R = float( mul( 1.1, pow( 1.75, fi ) ) ).toVar();

			If( R.div( hr ).lessThan( ds ).and( w1.greaterThan( 0. ) ), () => {

				const ch = float( .6 ).toVar();

				If( i.equal( 1 ), () => {

					ch.assign( .9 );

				} );

				If( i.equal( 2 ), () => {

					ch.assign( 1.35 );

				} );

				If( i.equal( 3 ), () => {

					ch.assign( 2. );

				} );

				If( i.equal( 4 ), () => {

					ch.assign( 3. );

				} );

				const cz = float( mul( .075, pow( 1.45, fi ) ) ).toVar();
				const u = float( uNs.x.mul( add( 1., mul( .06, fi ) ) ).add( cu.mul( R ) ).div( ch ) ).toVar(), z = float( el.mul( R ).add( hc ).add( mul( .10, sin( uTm.mul( 2.1 ).add( cu.mul( R ).mul( .8 ) ).add( fi.mul( 2. ) ) ) ) ) ).toVar();
				const v = float( z.div( cz ) ).toVar();
				const id = vec2( floor( vec2( u, v ) ) ).toVar();
				const h = float( h2( vec2( mod( id.x, 719. ).add( fi.mul( 37. ) ), id.y.add( fi.mul( 91. ) ) ) ) ).toVar();
				const de = float( exp( z.negate().div( 1.5 ) ).add( mul( .32, exp( z.negate().div( 9. ) ) ) ).add( mul( .10, exp( z.negate().div( 40. ) ) ) ) ).toVar();

				If( h.lessThan( N.mul( de ).mul( .95 ) ).and( z.greaterThan( 0. ) ), () => {

					const e = vec2( vec2( fract( u ).sub( .5 ).sub( fract( h.mul( 91.7 ) ).sub( .5 ).mul( .5 ) ), fract( v ).sub( .5 ).sub( fract( h.mul( 37.3 ) ).sub( .5 ).mul( .6 ) ) ).mul( vec2( ch, cz ) ) ).toVar();
					const ln = float( V.mul( .0048 ).mul( add( 1., mul( .35, fi ) ) ).add( .01 ) ).toVar(), rr = float( max( .0022, uPix.mul( R ).mul( .75 ) ) ).toVar();
					s.addAssign( w1.mul( smoothstep( ln, ln.mul( .3 ), abs( e.x ) ) ).mul( smoothstep( rr, rr.mul( .3 ), abs( e.y ) ) ).mul( min( div( .0022, uPix.mul( R ).mul( .75 ) ).add( .22 ), 1. ) ).mul( add( .4, mul( .6, fract( h.mul( 53.1 ) ) ) ) ) );

				} );

			} );

		} );

		const w2 = float( sub( 1., smoothstep( .55, .90, abs( cc ) ) ) ).toVar();

		If( w2.greaterThan( 0. ), () => {

			const sg = float( select( cu.greaterThanEqual( 0. ), 1., - 1. ) ).toVar(), D = float( 1.2 ).toVar();
			const k0 = float( floor( uNs.x.div( D ) ).add( select( sg.greaterThan( 0. ), 1., 0. ) ) ).toVar();

			Loop( 7, ( { i } ) => {

				const id = float( k0.add( sg.mul( float( i ) ) ) ).toVar(), sr = float( id.mul( D ).sub( uNs.x ) ).toVar();
				const t = float( sr.div( select( abs( du ).lessThan( .02 ), mul( .02, sg ), du ) ) ).toVar();

				If( t.greaterThan( ds ).or( t.lessThan( .25 ) ), () => {

					Continue();

				} );

				const q = vec2( vec2( dc, d.z ).mul( t ) ).toVar();
				const z = float( q.y.add( hc ) ).toVar(), cz = float( add( .13, mul( .026, abs( sr ) ) ) ).toVar();
				const g = vec2( vec2( uNs.y.add( q.x ), z ).div( cz ) ).toVar(), ic = vec2( floor( g ) ).toVar();
				const h = float( h2( vec2( mod( ic.x, 509. ).add( mod( id, 360. ).mul( 1.7 ) ), ic.y.add( mod( id, 97. ).mul( 3.1 ) ) ) ) ).toVar();
				const de = float( exp( z.negate().div( 1.5 ) ).add( mul( .32, exp( z.negate().div( 9. ) ) ) ).add( mul( .10, exp( z.negate().div( 40. ) ) ) ) ).toVar();

				If( h.lessThan( N.mul( de ).mul( .62 ) ).and( z.greaterThan( 0. ) ), () => {

					const e = vec2( fract( g ).sub( .5 ).sub( vec2( fract( h.mul( 91.7 ) ), fract( h.mul( 37.3 ) ) ).sub( .5 ).mul( .6 ) ).mul( cz ) ).toVar();
					const c0 = vec2( q.sub( e ) ).toVar();
					const lc = float( max( length( c0 ), 1e-3 ) ).toVar();
					const rd = vec2( c0.div( lc ) ).toVar();
					const ln = float( lc.mul( V ).mul( .0048 ).div( max( abs( sr ), .4 ) ).add( .003 ) ).toVar();
					const rr = float( max( .0022, uPix.mul( t ).mul( .75 ) ) ).toVar();
					const ea = float( dot( e, rd ) ).toVar(), eb = float( e.x.mul( rd.y ).sub( e.y.mul( rd.x ) ) ).toVar();
					s.addAssign( w2.mul( smoothstep( ln.add( rr ), ln.mul( .3 ), abs( ea ) ) ).mul( smoothstep( rr, rr.mul( .3 ), abs( eb ) ) ).mul( min( div( .0022, uPix.mul( t ).mul( .75 ) ).add( .22 ), 1. ) ).mul( add( .4, mul( .6, fract( h.mul( 53.1 ) ) ) ) ).mul( smoothstep( 8.4, 5., abs( sr ) ) ) );

				} );

			} );

		} );

	} );

	col.assign( mix( col, S.mul( 1.9 ), clamp( s.mul( .75 ), 0., .92 ) ) );

	return vec4( col, T );

}, { col: 'vec3', d: 'vec3', ds: 'float', return: 'vec4' } );
