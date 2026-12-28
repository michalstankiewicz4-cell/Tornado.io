/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, mul, max, log2, float, mix, smoothstep, add, vec3, vec4, vec2, If, normalize, sign, sqrt, abs, sub, select, length, bool, step, Loop, cos, sin, min, div, Break, clamp, dot, atan, fract, pow, exp, floor, reflect } from 'three/tsl';
import { uD_l, uK_l, uKl, uPix, uRn_l, uRa_l, uO, hL, uMk, uSl, uSw, uD_s, uSg, uZi, uRo, uMz, uBi_l, uMw, uKs, uTm, uLn_l, uLk, uK_s, uRc, uSun, uBo, uOp } from '../dane.js';
import { iu, inn, nmap, hgt, nrmOf, dune, vq, WD, VO, zwi, gorA, rzO } from './teren.js';
import { osM, oGZ, osH, roJ, lwJ, blR, gzR, oLW, bgR, oBZ, bgZ, blW, lwF, osS, osG } from './osobliwosci.js';
import { gd, gn } from './kafelki.js';
import { usQ, usI, usB, usS, usT, usH, usV, skl } from './rzezba.js';
import { rzQ, rzH, spM, spH, spV } from './rozpad.js';
import { rvB, rvK } from './rzeki.js';
import { rn } from './bomby.js';
import { gtN, gtM, oGJ } from './geotermia.js';
import { zbR, zbL_, zbZ, zbG } from './masy.js';
import { vn, fb, h2 } from './szum.js';
import { mat_ } from './materialy.js';
import { kom, tZ } from './slady.js';
import { mzO, moB } from './przyboj.js';
import { sunSh, lavaAt, lavaDir, bb, LO, LS, plumeSh, lavaGlow } from './swiatlo.js';
import { zbS } from './masy-cien.js';
import { sunT, irr, PI } from './atmosfera.js';



export const klN = /*@__PURE__*/ Fn( ( [ p, fp ] ) => {

	return mul( .50, uD_l( p.div( 47. ), 6., max( log2( fp.mul( 10.9 ) ), 0. ) ).g ).add( mul( .32, uD_l( p.yx.div( 17.3 ).add( .31 ), 6., max( log2( fp.mul( 29.6 ) ), 0. ) ).g ) ).add( mul( .18, uD_l( p.div( 5.1 ).add( .17 ), 6., max( log2( fp.mul( 100. ) ), 0. ) ).g ) );

}, { p: 'vec2', fp: 'float', return: 'float' } );

export const klL = /*@__PURE__*/ Fn( ( [ p, s ] ) => {

	const a = float( mix( 2., uK_l( iu( p ), 0. ).g.mul( 22. ), inn( p ) ) ).toVar();
	const w = float( smoothstep( 4.5, 13., a.sub( log2( max( s, .004 ) ) ) ) ).toVar();

	return add( .30, uKl.mul( add( .07, mul( .16, w ) ) ) ).sub( mul( 2.2, max( s.sub( .008 ), 0. ) ) );

}, { p: 'vec2', s: 'float', return: 'float' } );

export const terenF = /*@__PURE__*/ Fn( ( [ vP, vL, vZ ] ) => {

	const bF = float( 0. ).toVar();
	const P = vec3( vP ).toVar();
	const fp = float( vL.mul( uPix ) ).toVar();
	const nm = vec4( nmap( P.xy ) ).toVar();
	const om = float( osM( P.xy ) ).toVar();
	const ro = vec3( 1e3, 1., 0. ).toVar(), lw = vec3( 1e3, 1., 0. ).toVar();
	const bl = vec2( 0. ).toVar(), gd = vec2( P.xy.sub( oGZ ) ).toVar();
	const gr = float( 1e3 ).toVar(), bz = float( P.z ).toVar();

	If( om.greaterThan( 0. ), () => {

		bz.assign( hgt( P.xy, 0. ) );
		const n0 = vec3( nrmOf( nm ) ).toVar();
		const g0 = vec2( n0.xy.negate().div( n0.z ) ).toVar();
		const e = float( add( .22, fp.mul( .6 ) ) ).toVar();
		const gn = vec2( vec2( osH( P.xy.add( vec2( e, 0. ) ), bz.add( g0.x.mul( e ) ) ).sub( osH( P.xy.sub( vec2( e, 0. ) ), bz.sub( g0.x.mul( e ) ) ) ), osH( P.xy.add( vec2( 0., e ) ), bz.add( g0.y.mul( e ) ) ).sub( osH( P.xy.sub( vec2( 0., e ) ), bz.sub( g0.y.mul( e ) ) ) ) ).div( mul( 2., e ) ) ).toVar();
		const nn = vec3( normalize( vec3( gn.negate(), 1. ) ) ).toVar();
		nm.assign( vec4( sign( nn.xy ).mul( sqrt( abs( nn.xy ) ) ).mul( .5 ).add( .5 ), nm.b, nm.a ) );
		ro.assign( roJ( P.xy ) );
		lw.assign( lwJ( P.xy ) );
		bl.assign( blR( P.xy ) );
		gr.assign( gzR( gd ) );

	} );

	const ud = float( sub( 1., smoothstep( 500., 1100., vL ) ) ).toVar();
	const uq = vec4( 1e3, 0., 0., 0. ).toVar();
	const ub = vec2( 0. ).toVar();
	const us = float( 0. ).toVar(), sU = float( 0. ).toVar(), gU = float( 0. ).toVar();

	If( ud.greaterThan( 0. ), () => {

		uq.assign( usQ( P.xy ) );

		If( usI( uq ), () => {

			ub.assign( usB( P.xy, uq ) );
			sU.assign( usS( P.xy, uq ) );
			const ut = vec3( usT( uq ) ).toVar();
			const dl_ = float( ut.y.negate().sub( ut.z ).sub( 28. ) ).toVar();

			If( abs( uq.z.sub( 41. ) ).lessThan( .5 ), () => {

				dl_.assign( - 100. );

			} );

			us.assign( ud.mul( smoothstep( 47., 38., uq.x ) ).mul( smoothstep( dl_, dl_.add( 8. ), uq.x ) ) );
			const e = float( add( .25, fp.mul( .7 ) ) ).toVar();
			const a1 = vec2( P.xy.add( vec2( e, 0. ) ) ).toVar(), a2 = vec2( P.xy.sub( vec2( e, 0. ) ) ).toVar(), a3 = vec2( P.xy.add( vec2( 0., e ) ) ).toVar(), a4 = vec2( P.xy.sub( vec2( 0., e ) ) ).toVar();
			const gn = vec2( vec2( usH( a1, usQ( a1 ), ub ).sub( usH( a2, usQ( a2 ), ub ) ), usH( a3, usQ( a3 ), ub ).sub( usH( a4, usQ( a4 ), ub ) ) ).div( mul( 2., e ) ) ).toVar();
			const pb = vec2( select( sU.greaterThan( .5 ), P.xy.add( usV( uq.z ).mul( max( sub( 45., uq.x ), 0. ) ) ), P.xy.sub( usV( uq.z ).mul( max( uq.x.add( ut.y ).add( ut.z ).add( 30. ), 0. ) ) ) ) ).toVar();
			gn.addAssign( vec2( hgt( pb.add( vec2( 9., 0. ) ), 0. ).sub( hgt( pb.sub( vec2( 9., 0. ) ), 0. ) ), hgt( pb.add( vec2( 0., 9. ) ), 0. ).sub( hgt( pb.sub( vec2( 0., 9. ) ), 0. ) ) ).div( 18. ) );
			gU.assign( length( gn ) );
			const nn = vec3( normalize( vec3( gn.negate(), 1. ) ) ).toVar();
			nn.assign( normalize( mix( nrmOf( nm ), nn, us ) ) );
			nm.assign( vec4( sign( nn.xy ).mul( sqrt( abs( nn.xy ) ) ).mul( .5 ).add( .5 ), nm.b, nm.a ) );

		} );

	} );

	const rz = vec4( 1e3, 0., 0., 0. ).toVar();
	const rw = float( 0. ).toVar();

	If( vL.lessThan( 9000. ), () => {

		rz.assign( rzQ( P.xy ) );

	} );

	If( rz.x.lessThan( 14. ).and( ud.greaterThan( 0. ) ), () => {

		rw.assign( ud.mul( smoothstep( 14., 11., rz.x ) ) );
		const e = float( add( .2, fp.mul( .7 ) ) ).toVar();
		const gn = vec2( vec2( rzH( P.xy.add( vec2( e, 0. ) ) ).sub( rzH( P.xy.sub( vec2( e, 0. ) ) ) ), rzH( P.xy.add( vec2( 0., e ) ) ).sub( rzH( P.xy.sub( vec2( 0., e ) ) ) ) ).div( mul( 2., e ) ) ).toVar();
		const n0 = vec3( nrmOf( nm ) ).toVar();
		gU.assign( max( gU, length( gn ).mul( rw ) ) );
		const nn = vec3( normalize( vec3( n0.xy.div( n0.z ).sub( gn.mul( rw ) ), 1. ) ) ).toVar();
		nm.assign( vec4( sign( nn.xy ).mul( sqrt( abs( nn.xy ) ) ).mul( .5 ).add( .5 ), nm.b, nm.a ) );

	} );

	const rd = float( rz.z.mul( ud ) ).toVar();
	const rb = vec4( rvB( P.xy ) ).toVar();
	const rf = float( sub( 1., smoothstep( 900., 1500., vL ) ) ).toVar();
	const rg = float( 0. ).toVar();

	If( rb.x.lessThan( add( 1.7, mul( 1.2, rb.y ) ) ).and( rf.greaterThan( 0. ) ).and( fp.lessThan( 1.2 ) ), () => {

		rg.assign( rf.mul( smoothstep( add( 1.6, mul( 1.1, rb.y ) ), add( .9, mul( .8, rb.y ) ), rb.x ) ) );
		const e = float( add( .10, fp.mul( .7 ) ) ).toVar();
		const gr_ = vec2( 0. ).toVar();
		const rn = vec4( uRn_l( P.xy, 0. ) ).toVar();
		const gw_ = bool( gtN( P.xy ).y.greaterThan( 0. ) ).toVar();
		const ly = float( step( abs( rn.z ).sub( abs( rn.x ).mul( .98 ) ), 0. ) ).toVar();

		Loop( 4, ( { i } ) => {

			const a_ = float( float( i ).mul( 1.5707963 ) ).toVar();
			const of = vec2( cos( a_ ), sin( a_ ) ).toVar();
			const q = vec2( P.xy.add( of.mul( e ) ) ).toVar();
			const b = float( hgt( q, 0. ) ).toVar();

			If( us.greaterThan( 0. ), () => {

				b.assign( usH( q, usQ( q ), ub ) );

			} );

			const rm = vec4( uRn_l( q, 0. ) ).toVar();
			const ds_ = vec2( mix( rm.xy, rm.zw, ly ) ).toVar();

			If( gw_, () => {

				ds_.assign( gtN( q ) );
				b.assign( osH( q, b ) );

			} );

			gr_.addAssign( of.mul( rvK( q, ds_.x, ds_.y, b ) ) );

		} );

		gr_.divAssign( mul( 2., e ) );
		gr_.mulAssign( min( 1., div( 6., max( length( gr_ ), 1e-3 ) ) ) );
		const nn = vec3( normalize( vec3( gr_.negate(), 1. ) ) ).toVar();
		nn.assign( normalize( mix( nrmOf( nm ), nn, rg ) ) );
		nm.assign( vec4( sign( nn.xy ).mul( sqrt( abs( nn.xy ) ) ).mul( .5 ).add( .5 ), nm.b, nm.a ) );
		us.mulAssign( sub( 1., rg.mul( .9 ) ) );

	} );

	const zo = vec4( zbR( P.xy ) ).toVar();
	const zf = vec4( 0. ).toVar();

	If( zo.x.greaterThanEqual( 0. ), () => {

		zf.assign( uRa_l( vec3( zo.yz, zo.x ), 0. ) );

		If( abs( zf.x ).greaterThan( .02 ).or( zf.y.greaterThan( .02 ) ), () => {

			const sc = float( div( 256., zbL_( zo.x ) ) ).toVar();
			const gb = vec2( zf.zw.mul( sc ) ).toVar();
			const e = float( add( .12, fp.mul( .8 ) ) ).toVar();
			const dl = float( 1. ).toVar();

			If( zo.x.greaterThan( .5 ).and( zo.x.lessThan( 1.5 ) ).and( zf.x.lessThan( 0. ) ), () => {

				dl.assign( zbZ( 1., zf.x.sub( .02 ), 0. ).sub( zbZ( 1., zf.x.add( .02 ), 0. ) ).div( - .04 ) );

			} );

			const gs = vec2( vec2( zbG( P.xy.add( vec2( e, 0. ) ), zo.x, zf.y ).sub( zbG( P.xy.sub( vec2( e, 0. ) ), zo.x, zf.y ) ), zbG( P.xy.add( vec2( 0., e ) ), zo.x, zf.y ).sub( zbG( P.xy.sub( vec2( 0., e ) ), zo.x, zf.y ) ) ).div( mul( 2., e ) ).mul( smoothstep( 1.6, .4, fp ) ) ).toVar();
			const n0 = vec3( nrmOf( nm ) ).toVar();
			const nn = vec3( normalize( vec3( n0.xy.div( n0.z ).sub( gb.mul( dl ) ).sub( gs ), 1. ) ) ).toVar();
			nm.assign( vec4( sign( nn.xy ).mul( sqrt( abs( nn.xy ) ) ).mul( .5 ).add( .5 ), mix( nm.b, .5, smoothstep( .02, .4, zf.y ) ), nm.a ) );
			us.mulAssign( sub( 1., smoothstep( .1, .6, zf.y ) ) );

		} );

	} );

	const sp = float( 0. ).toVar(), spD = float( 0. ).toVar();
	const spN = vec3( 0., 0., 1. ).toVar();
	const spP = vec2( P.xy ).toVar();
	const spI = float( 0. ).toVar();

	If( vL.lessThan( 4000. ), () => {

		sp.assign( spM( P.xy ) );

	} );

	If( sp.greaterThan( 0. ), () => {

		const nr = float( smoothstep( .030, .012, fp ) ).toVar();

		If( nr.greaterThan( 0. ), () => {

			const vv = vec3( normalize( uO.sub( P ) ) ).toVar();
			const st = vec2( vv.xy.negate().div( max( vv.z, .10 ) ).mul( .16 ).div( 14. ) ).toVar();
			const h = float( 0. ).toVar(), ph = float( 0. ).toVar(), z_ = float( 0. ).toVar();
			const q = vec2( P.xy ).toVar();

			Loop( 14, () => {

				h.assign( spH( q ) );

				If( h.greaterThanEqual( z_ ), () => {

					Break();

				} );

				ph.assign( h.sub( z_ ) );
				q.addAssign( st );
				z_.subAssign( .16 / 14. );

			} );

			const k = float( clamp( h.sub( z_ ).div( max( h.sub( z_ ).sub( ph ), 1e-4 ) ), 0., 1. ) ).toVar();

			If( z_.lessThan( 0. ), () => {

				q.subAssign( st.mul( k ) );

			} );

			spP.assign( mix( P.xy, q, nr ) );
			spD.assign( min( spH( spP ), 0. ).mul( nr ) );
			const e = float( add( .006, fp.mul( .6 ) ) ).toVar();
			const g = vec2( vec2( spH( spP.add( vec2( e, 0. ) ) ).sub( spH( spP.sub( vec2( e, 0. ) ) ) ), spH( spP.add( vec2( 0., e ) ) ).sub( spH( spP.sub( vec2( 0., e ) ) ) ) ).div( mul( 2., e ) ) ).toVar();
			spN.assign( normalize( vec3( clamp( g, - 2.5, 2.5 ).negate().mul( nr ), 1. ) ) );

		} );

		spI.assign( spV( spP.add( mul( .11, vec2( vn( spP.mul( 2.1 ) ), vn( spP.mul( 2.1 ).add( 7. ) ) ).sub( .5 ) ) ).div( .56 ) ).y );

	} );

	const m = mat_( P, nm, fp ).toVar();
	const v = vec3( normalize( uO.sub( P ) ) ).toVar();
	m.get( 'n' ).assign( normalize( m.get( 'n' ).add( v.mul( max( 0., sub( .12, dot( m.get( 'n' ), v ) ) ) ) ) ) );
	const wl = float( select( inn( P.xy ).greaterThan( .5 ), hL( iu( P.xy ) ), 400. ) ).toVar();
	const wt = float( sub( 1., smoothstep( .2, 2.2, P.z.sub( wl ) ) ).mul( step( 401., wl ) ) ).toVar();
	const un = float( smoothstep( .3, - .5, P.z.sub( wl ) ).mul( step( 401., wl ) ) ).toVar();
	m.get( 'a' ).mulAssign( mix( 1., .42, wt.mul( sub( 1., m.get( 'snow' ) ) ) ) );
	const pd = float( 0. ).toVar(), wm = float( uMk ).toVar();

	If( uMk.greaterThan( .01 ), () => {

		const wn = float( fb( P.xy.div( 5.3 ) ).mul( .55 ).add( fb( P.xy.div( 61. ).add( 3. ) ).mul( .45 ) ) ).toVar();
		const wy = float( smoothstep( wn.sub( .13 ), wn.add( .13 ), uMk.mul( 1.45 ).sub( .10 ) ) ).toVar();
		const wk = float( uMk ).toVar();

		If( uMk.lessThan( .62 ).and( fp.lessThan( .03 ) ), () => {

			const s = float( 0. ).toVar();

			Loop( 3, ( { i } ) => {

				const fi = float( i ).toVar();
				const k = vec3( kom( P.xy.div( add( .055, mul( .030, fi ) ) ).add( fi.mul( 19.7 ) ), .55 ) ).toVar();
				s.assign( max( s, step( k.z, uMk.mul( .95 ) ).mul( smoothstep( .34, .27, length( k.xy ).mul( add( 1., mul( .10, sin( k.z.mul( 90. ).add( atan( k.y, k.x ).mul( 5. ) ) ) ) ) ) ) ) ) );

			} );

			wk.assign( mix( uMk, s, smoothstep( .62, .40, uMk ).mul( smoothstep( .03, .012, fp ) ) ) );

		} );

		wm.assign( mix( wk, wy, uSl.x ) );

	} );

	If( true, () => {

		const sk = float( smoothstep( .55, 1.1, length( nrmOf( nm ).xy ).div( nrmOf( nm ).z ) ) ).toVar();

		If( uSl.z.greaterThan( .01 ).and( sk.greaterThan( 0. ) ), () => {

			const u = float( dot( P.xy, vec2( .83, .55 ) ) ).toVar();
			const s = float( smoothstep( .52, .74, vn( vec2( u.mul( .62 ), P.z.mul( .035 ) ) ).mul( .6 ).add( vn( vec2( u.mul( 2.3 ), P.z.mul( .09 ).add( 7. ) ) ).mul( .4 ) ) ).mul( sub( 1., smoothstep( .6, 3., fp ).mul( .7 ) ) ) ).toVar();
			m.get( 'a' ).mulAssign( sub( 1., mul( .52, s ).mul( sk ).mul( uSl.z ).mul( sub( 1., m.get( 'snow' ) ) ) ) );
			m.get( 'wet' ).assign( max( m.get( 'wet' ), mul( .8, s ).mul( sk ).mul( uSl.z ).mul( uMk ).mul( sub( 1., m.get( 'snow' ) ) ) ) );

		} );

	} );

	If( uSl.w.greaterThan( .01 ), () => {

		const dn = float( smoothstep( .05, .3, dune( P.xy ) ).mul( uSl.w ).mul( sub( 1., m.get( 'snow' ) ) ) ).toVar();

		If( dn.greaterThan( 0. ), () => {

			m.get( 'a' ).mulAssign( sub( 1., mul( .10, dn ) ) );

			If( fp.lessThan( .012 ), () => {

				const g = vec2( 0. ).toVar();

				Loop( 2, ( { i } ) => {

					const fi = float( i ).toVar();
					const k = vec3( kom( P.xy.div( add( .021, mul( .013, fi ) ) ).add( fi.mul( 7.7 ) ), .6 ) ).toVar();
					const l = float( length( k.xy ) ).toVar();
					g.addAssign( k.xy.div( max( l, .02 ) ).mul( smoothstep( .06, .22, l ).mul( smoothstep( .40, .26, l ) ).sub( mul( .7, smoothstep( .26, .36, l ) ).mul( smoothstep( .50, .40, l ) ) ) ) );

				} );

				m.get( 'n' ).assign( normalize( m.get( 'n' ).add( vec3( g.negate().mul( .62 ).mul( dn ).mul( smoothstep( .012, .004, fp ) ), 0. ) ) ) );

			} );

		} );

	} );

	If( uSw.greaterThan( .02 ).and( om.lessThanEqual( 0. ) ).and( us.lessThan( .5 ) ), () => {

		const rs = float( smoothstep( .35, .9, length( nrmOf( nm ).xy ).div( nrmOf( nm ).z ) ).mul( sub( 1., m.get( 'snow' ) ) ).mul( sub( 1., smoothstep( 2.4, 1.0, vq( P.xy ) ) ) ) ).toVar();
		const s = float( rs.mul( smoothstep( .12, .55, uSw.mul( add( 1., mul( .3, smoothstep( 900., 2400., P.z ) ) ) ) ) ).mul( smoothstep( .50, .72, m.get( 'n' ).z.add( mul( .22, uD_s( P.xy.div( 4.7 ), 0. ).b.sub( .5 ) ) ) ) ) ).toVar();
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .84, .87, .92 ), s.mul( .92 ) ) );
		m.get( 'snow' ).assign( max( m.get( 'snow' ), s ) );

	} );

	If( vZ.x.greaterThan( 0. ), () => {

		const k = float( smoothstep( .012, .07, vZ.x ) ).toVar();
		const n0 = vec3( nrmOf( nm ) ).toVar();
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), normalize( n0.add( vec3( vZ.yz.negate().mul( n0.z ), 0. ) ) ), k ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .86, .885, .93 ), k ) );
		m.get( 'snow' ).assign( max( m.get( 'snow' ), k ) );
		m.get( 'wet' ).mulAssign( sub( 1., k ) );

	} );

	If( uSg.greaterThan( .03 ).and( m.get( 'snow' ).greaterThan( .01 ) ), () => {

		const gs = float( smoothstep( .04, .42, uSg.mul( add( 1., mul( .6, smoothstep( 900., 2400., P.z ) ) ) ) ).mul( m.get( 'snow' ) ) ).toVar();
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), nrmOf( nm ), mul( .82, gs ) ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .86, .885, .93 ), mul( .75, gs ) ) );

	} );

	If( uMk.greaterThan( .01 ).or( uKl.greaterThan( .01 ) ), () => {

		const n0 = vec3( nrmOf( nm ) ).toVar();
		const s0 = float( length( n0.xy ).div( n0.z ) ).toVar();
		const zg_ = float( 0. ).toVar();

		If( uKl.greaterThan( .01 ).and( s0.lessThan( .12 ) ), () => {

			const lv_ = float( klL( P.xy, s0 ) ).toVar();
			zg_.assign( lv_.sub( klN( P.xy, fp ) ) );
			const ch_ = float( sub( 1., smoothstep( .02, .2, dune( P.xy ) ) ).mul( sub( 1., m.get( 'snow' ) ) ).mul( smoothstep( .0, .06, uKl ) ) ).toVar();
			pd.assign( mix( smoothstep( float( - .002 ).sub( fp.mul( .02 ) ), add( .002, fp.mul( .02 ) ), zg_ ), smoothstep( .36, .64, lv_ ), smoothstep( 1.5, 6., fp ) ).mul( ch_ ) );
			wm.assign( max( wm, smoothstep( - .040, - .004, zg_ ).mul( ch_ ).mul( min( uKl.mul( 5. ), 1. ) ) ) );

		} );

		m.get( 'a' ).mulAssign( mix( 1., .56, wm.mul( sub( 1., m.get( 'snow' ) ) ).mul( sub( 1., mul( .5, smoothstep( .3, .9, s0 ) ) ) ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), mix( m.get( 'a' ).mul( .62 ), vec3( .105, .080, .056 ), clamp( zg_.mul( 11. ), 0., .75 ) ), pd ) );

		If( uZi.w.greaterThan( .01 ).and( pd.greaterThan( 0. ) ), () => {

			/* lód od brzegu ku środkowi */

			const zl = float( smoothstep( .0, .03, uZi.w.mul( .16 ).sub( max( zg_, 0. ) ).add( mul( .02, vn( P.xy.mul( 1.9 ) ).sub( .5 ) ) ) ) ).toVar();
			const k0 = vec4( uD_s( P.xy.div( 2.7 ), 4. ) ).toVar();
			m.get( 'a' ).assign( mix( m.get( 'a' ), mix( vec3( .13, .145, .145 ), vec3( .50, .55, .58 ), clamp( add( .2, mul( .8, smoothstep( .45, .9, k0.b ) ) ).add( mul( .5, vn( P.xy.mul( 3.1 ) ).sub( .5 ) ) ), 0., 1. ) ), pd.mul( zl ).mul( .85 ) ) );

		} );

		m.get( 'wet' ).assign( max( m.get( 'wet' ), max( pd, mul( .35, wm ).mul( sub( 1., m.get( 'snow' ) ) ) ) ) );
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), vec3( 0., 0., 1. ), pd.mul( .96 ) ) ) );

	} );

	If( uSl.y.greaterThan( .004 ).and( om.lessThanEqual( 0. ).or( bl.y.greaterThan( 0. ) ) ), () => {

		const gk = float( uSl.y.mul( smoothstep( 1.2, .5, length( nrmOf( nm ).xy ).div( nrmOf( nm ).z ) ) ).mul( add( .55, mul( .9, fb( P.xy.div( 2.3 ) ) ) ) ) ).toVar();
		const nr = float( smoothstep( .0062, .0024, fp ) ).toVar();
		const g = vec2( 0. ).toVar();
		const cv_ = float( 0. ).toVar();

		If( nr.greaterThan( 0. ), () => {

			Loop( 3, ( { i } ) => {

				const fi = float( i ).toVar();
				const s = float( add( .020, mul( .009, fi ) ) ).toVar();
				const k = vec3( kom( P.xy.div( s ).add( fi.mul( 13.3 ) ), .45 ) ).toVar();
				const r_ = float( add( .24, mul( .20, fract( k.z.mul( 17. ) ) ) ) ).toVar();
				const l = float( length( k.xy ).div( r_ ) ).toVar();

				If( k.z.mul( 1.25 ).lessThan( gk ).and( l.lessThan( 1. ) ), () => {

					g.assign( k.xy.div( r_ ).mul( .92 ) );
					cv_.assign( 1. );

				} );

			} );

		} );

		const fa = float( clamp( gk.mul( .72 ), 0., .85 ) ).toVar();
		const co = float( mix( fa, cv_, nr ) ).toVar();
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .74, .79, .83 ), co.mul( .94 ) ) );
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), normalize( vec3( g, sqrt( max( sub( 1., dot( g, g ) ), .05 ) ) ) ), cv_.mul( nr ) ) ) );
		m.get( 'wet' ).assign( max( m.get( 'wet' ), co.mul( .5 ) ) );

	} );

	If( un.greaterThan( 0. ), () => {

		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .16, .155, .13 ).mul( add( .6, mul( .8, uD_s( P.xy.div( 3.1 ), 1. ).a ) ) ), un.mul( .7 ) ) );

	} );

	If( om.greaterThan( 0. ), () => {

		const d9 = float( sub( 1., smoothstep( .03, .2, fp ) ) ).toVar();
		const t0 = vec4( uD_s( P.xy.div( 2.3 ), 1. ) ).toVar(), t1 = vec4( uD_s( P.xy.div( 13. ), 0. ) ).toVar();

		If( gr.lessThan( 60. ), () => {

			const dp = float( sub( 791.46, P.z ) ).toVar();
			const sc = float( smoothstep( 35.5, 33., gr ) ).toVar();
			const b = float( fract( P.z.div( 6.7 ).add( mul( .9, t1.b ) ).add( mul( 1.1, vn( gd.mul( .045 ) ) ) ).add( mul( .35, vn( gd.mul( .17 ) ) ) ) ) ).toVar();
			const wl = vec3( mix( vec3( .40, .285, .18 ), vec3( .27, .175, .115 ), smoothstep( .35, .6, b ).mul( smoothstep( 1., .85, b ) ) ).mul( add( .55, mul( .9, t1.b ) ) ) ).toVar();
			const fl = float( smoothstep( 32., 25., gr ) ).toVar();
			wl.assign( mix( wl, vec3( .16, .135, .12 ).mul( add( .5, t0.a ) ), fl.mul( .8 ) ) );
			wl.assign( mix( wl, vec3( .035, .03, .028 ), fl.mul( smoothstep( .35, .7, vn( gd.mul( .21 ).add( 5. ) ).add( mul( .3, t0.b.sub( .5 ) ) ) ) ) ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), wl, sc ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), m.get( 'a' ).mul( vec3( .80, .74, .70 ) ), smoothstep( 48., 36., gr ).mul( sub( 1., sc ) ).mul( .6 ) ) );
			m.get( 'snow' ).mulAssign( smoothstep( 36., 58., gr ) );

		} );

		If( lw.x.sub( lw.y ).lessThan( 60. ), () => {

			const e = float( lw.x.sub( lw.y ) ).toVar();
			const k = float( smoothstep( 34., 9., e.add( mul( 16., t1.b.sub( .5 ) ) ) ) ).toVar();
			const c = vec3( mix( vec3( .040, .036, .035 ), vec3( .115, .055, .036 ), smoothstep( .40, .70, vn( P.xy.sub( oLW ).mul( .07 ) ).add( mul( .35, t1.b.sub( .5 ) ) ) ) ).mul( add( .6, mul( .8, t0.a ) ) ) ).toVar();
			const b = float( fract( P.z.div( 4.6 ).add( mul( 1.2, t1.b ) ).add( mul( .9, vn( P.xy.sub( oLW ).mul( .06 ) ) ) ) ) ).toVar();
			c.mulAssign( mix( 1., add( .55, mul( .7, b ) ), smoothstep( 8., 4., e ) ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), c, k.mul( .92 ) ) );
			m.get( 'snow' ).mulAssign( smoothstep( 12., 45., e ) );
			m.get( 'wet' ).mulAssign( sub( 1., k ) );

		} );

		If( ro.x.sub( ro.y ).lessThan( 40. ), () => {

			const e = float( ro.x.sub( ro.y ) ).toVar();
			const k = float( smoothstep( 11., 1., e.add( mul( 7., t1.b.sub( .5 ) ) ).add( mul( 3., t0.b.sub( .5 ) ) ) ) ).toVar();
			const kc = vec4( mix( vec4( .5 ), uD_s( P.xy.div( 3.7 ), 4. ), sub( 1., smoothstep( .02, .1, fp ) ) ) ).toVar();
			m.get( 'a' ).assign( mix( m.get( 'a' ), mix( vec3( .052, .044, .038 ), vec3( .020, .017, .015 ), smoothstep( 5., .5, e ) ).mul( add( .7, mul( .6, t0.a ) ) ).mul( sub( 1., mul( .5, smoothstep( .5, .9, kc.b ) ) ) ), k ) );
			m.get( 'wet' ).assign( max( m.get( 'wet' ), k.mul( .55 ).mul( smoothstep( 6., 1., e ) ) ) );
			m.get( 'snow' ).mulAssign( mix( 1., .55, k ) );

		} );

		const bg = vec2( bgR( P.xy ) ).toVar();

		If( bg.y.greaterThan( 0. ), () => {

			const dp = float( oBZ.sub( P.z ) ).toVar();
			const zn = vec3( bgZ( P.xy, dp ) ).toVar();
			const su = float( smoothstep( .02, .45, dp.negate().add( mul( .12, t1.b.sub( .5 ) ) ) ) ).toVar();
			const to = vec3( mix( vec3( .045, .034, .023 ), vec3( .155, .120, .078 ), su ).mul( add( .7, mul( .6, t0.a ) ) ) ).toVar();
			const sc = float( smoothstep( .30, .62, t0.b.mul( .55 ).add( t1.a.mul( .45 ) ) ).mul( clamp( zn.x.add( zn.y ).add( zn.z ), 0., 1. ) ) ).toVar();
			to.assign( mix( to, vec3( .235, .180, .105 ).mul( add( .55, mul( .9, t0.a ) ) ), sc.mul( add( .35, mul( .4, su ) ) ) ) );
			const rz_ = vec3( mix( vec3( .33, .255, .140 ), mix( vec3( .095, .150, .040 ), vec3( .110, .160, .066 ), zn.y ), uRo.z ).mul( add( .55, mul( .35, t1.a ) ) ) ).toVar();
			to.assign( mix( to, rz_, clamp( zn.x.add( zn.y ).add( zn.z.mul( .8 ) ), 0., 1. ).mul( smoothstep( 110., 420., vL ) ).mul( .85 ) ) );
			const k = float( smoothstep( .05, .75, bg.y.add( mul( .35, t1.b.sub( .5 ) ) ) ) ).toVar();
			m.get( 'a' ).assign( mix( m.get( 'a' ), to, k ) );
			m.get( 'wet' ).assign( max( m.get( 'wet' ).mul( sub( 1., k.mul( .5 ) ) ), k.mul( sub( 1., su ) ).mul( .75 ) ) );
			m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), normalize( vec3( nrmOf( nm ).xy.add( t0.rg.mul( 2. ).sub( 1. ).mul( .35 ).mul( d9 ) ), 1. ) ), k ) ) );
			m.get( 'snow' ).mulAssign( mix( 1., smoothstep( - .02, .10, dp.negate() ), k ) );

		} );

		If( bl.y.greaterThan( 0. ), () => {

			const g = float( bl.x.sub( blW() ) ).toVar();
			const k = float( bl.y ).toVar();
			const kc = vec4( mix( vec4( .5, .5, .35, .5 ), uD_s( P.xy.div( 1.9 ), 4. ), sub( 1., smoothstep( .012, .06, fp ) ) ) ).toVar();
			const su = float( smoothstep( .10, .34, g.add( mul( .10, t1.b.sub( .5 ) ) ) ).mul( sub( 1., mul( .8, uMk ) ) ) ).toVar();
			const wt_ = float( smoothstep( .17, .02, g ) ).toVar();
			const md = vec3( mix( vec3( .150, .108, .070 ), vec3( .350, .275, .195 ), su ).mul( add( .78, mul( .44, t0.a ) ) ) ).toVar();
			md.mulAssign( sub( 1., mul( .62, su ).mul( smoothstep( .45, .9, kc.b ) ) ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), md, k ) );
			m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), normalize( vec3( nrmOf( nm ).xy.add( kc.rg.mul( 2. ).sub( 1. ).mul( .5 ).mul( su ) ).add( t0.rg.mul( 2. ).sub( 1. ).mul( .28 ).mul( sub( 1., su ) ).mul( d9 ) ), 1. ) ), k ) ) );
			m.get( 'wet' ).assign( max( m.get( 'wet' ).mul( sub( 1., k.mul( su ) ) ), k.mul( sub( 1., su ) ).mul( mix( .5, .95, wt_ ) ) ) );
			m.get( 'snow' ).mulAssign( mix( 1., .35, k.mul( smoothstep( .2, 0., g ) ) ) );

		} );

	} );

	If( P.z.lessThan( uMz.y.add( 16. ) ).and( mzO( P.xy ).greaterThan( .5 ) ), () => {

		const zs = float( P.z.sub( uMz.x ) ).toVar();
		const n5 = float( vn( P.xy.div( 3.7 ) ).sub( .5 ) ).toVar();
		const sl0 = float( length( nrmOf( nm ).xy ).div( nrmOf( nm ).z ) ).toVar();
		const pl_ = float( smoothstep( .06, .5, dune( P.xy ).add( sub( 1., inn( P.xy ) ).mul( min( 1., mul( 2.5, uBi_l( P.xy.div( WD ).add( .5 ), 3., 2.5 ).b ) ) ) ) ).mul( smoothstep( .6, .3, sl0 ) ) ).toVar();
		const be = float( pl_.mul( smoothstep( 13., 5., P.z.sub( uMz.y ) ) ) ).toVar();
		const sa = vec3( mix( vec3( .545, .455, .335 ), vec3( .640, .555, .425 ), vn( P.xy.div( 61. ) ) ).mul( add( .90, mul( .20, uD_s( P.xy.div( 2.1 ), 1. ).a ) ) ) ).toVar();
		m.get( 'a' ).assign( mix( m.get( 'a' ), sa, be.mul( .85 ) ) );

		If( pl_.lessThan( .6 ).and( zs.lessThan( 4. ) ), () => {

			const k9 = vec4( uD_s( P.xy.div( 6.1 ), 0. ) ).toVar();
			m.get( 'a' ).assign( mix( m.get( 'a' ), mix( vec3( .150, .135, .115 ), vec3( .290, .255, .205 ), k9.a ), sub( 1., pl_ ).mul( smoothstep( 4., .5, zs ) ) ) );

		} );

		const mo = float( smoothstep( uMz.z.mul( 1.25 ).add( .12 ), uMz.z.mul( .55 ), zs.add( n5.mul( .10 ).mul( uMz.z ) ) ).mul( step( - 60., zs ) ) ).toVar(), fi_ = float( mul( .35, smoothstep( uMz.z.mul( .9 ), .0, zs ) ).mul( mo ) ).toVar();
		const bk = float( sub( 1., smoothstep( 900., 1500., vL ) ) ).toVar();

		If( bk.greaterThan( 0. ).and( zs.lessThan( uMz.z.mul( 1.6 ).add( .1 ) ) ), () => {

			const q = vec2( moB( P.xy, zs.add( n5.mul( .05 ).mul( uMz.z ) ) ).mul( step( - 60., zs ) ) ).toVar();
			mo.assign( mix( mo, q.y, bk ) );
			fi_.assign( mix( fi_, q.x, bk ) );

		} );

		const py_ = float( smoothstep( uMw.y.add( .05 ), uMw.y.sub( .50 ), P.z.add( mul( .16, n5 ) ).add( mul( .10, vn( P.xy.div( .9 ) ).sub( .5 ) ) ) ) ).toVar();
		py_.mulAssign( mul( .52, step( - 60., zs ) ) );
		mo.assign( py_.add( sub( 1., py_ ).mul( mo ) ) );
		m.get( 'a' ).mulAssign( mix( vec3( 1. ), vec3( .44, .46, .50 ), mo.mul( sub( 1., m.get( 'snow' ) ) ) ) );
		m.get( 'snow' ).mulAssign( sub( 1., mo ) );
		m.get( 'wet' ).assign( max( m.get( 'wet' ), mo.mul( mix( .12, .30, pl_ ) ).add( mul( .55, fi_ ) ) ) );
		bF.assign( fi_.mul( step( - .05, zs ) ) );
		const zm_ = float( smoothstep( uMw.y.add( .12 ), uMw.y.sub( .10 ), P.z.add( mul( .10, n5 ) ) ) ).toVar();

		If( mo.add( zm_ ).greaterThan( .02 ), () => {

			m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), nrmOf( nm ), max( max( mul( .55, mo ), mul( .95, fi_ ) ), mul( .92, zm_ ) ).mul( pl_ ) ) ) );

		} );

		If( zs.lessThan( - .05 ).and( zs.greaterThan( - 7. ) ).and( fp.lessThan( .6 ) ), () => {

			const u = vec2( P.xy.add( uKs.xy.mul( zs ) ) ).toVar();
			const a = float( uD_s( u.div( 3.9 ).add( uTm.mul( vec2( .021, .013 ) ) ), 4. ).b ).toVar(), b = float( uD_s( u.yx.div( 3.1 ).sub( uTm.mul( vec2( .017, .024 ) ) ), 4. ).b ).toVar();
			const cu = float( pow( clamp( a.mul( .55 ).add( b.mul( .55 ) ), 0., 1. ), 2.2 ).mul( 2.3 ) ).toVar();
			m.get( 'a' ).mulAssign( mix( 1., add( .55, mul( .95, cu ) ), smoothstep( - .05, - .5, zs ).mul( smoothstep( - 7., - 2., zs ) ).mul( smoothstep( .6, .1, fp ) ).mul( clamp( uKs.z.mul( 3. ), 0., 1. ) ) ) );

		} );

	} );

	If( rb.x.lessThan( 60. ), () => {

		const zs = float( P.z.sub( rb.w ) ).toVar();
		const k1 = vec4( mix( vec4( .5, .5, .5, .5 ), uD_s( P.xy.div( 1.35 ), 1. ), smoothstep( .05, .012, fp ) ) ).toVar(), k2 = vec4( mix( vec4( .5 ), uD_s( P.xy.div( 5.3 ), 1. ), smoothstep( .25, .06, fp ) ) ).toVar();
		const zw_ = vec3( mix( vec3( .205, .185, .160 ), vec3( .400, .365, .310 ), k1.b.mul( .6 ).add( k2.a.mul( .4 ) ) ).mul( add( .72, mul( .56, k1.b ) ) ) ).toVar();
		const br = float( smoothstep( add( 2., mul( 2.6, rb.y ) ), .3, rb.x ).mul( rf ).mul( step( - 1.5, rb.z ) ) ).toVar();
		m.get( 'a' ).assign( mix( m.get( 'a' ), zw_, br.mul( .92 ) ) );
		m.get( 'n' ).assign( normalize( m.get( 'n' ).add( br.mul( vec3( k1.rg.mul( 2. ).sub( 1. ).mul( .55 ).add( k2.rg.mul( 2. ).sub( 1. ).mul( .35 ) ), 0. ) ) ) ) );
		const mo = float( smoothstep( add( .45, mul( .5, rb.z ) ), .04, rb.x.add( k2.b.sub( .5 ).mul( .8 ) ) ).mul( rf ).mul( step( zs, add( 3., rb.z.mul( 3. ) ) ) ) ).toVar();
		m.get( 'a' ).mulAssign( mix( 1., mix( .50, .86, smoothstep( .02, - .25, zs ).mul( step( rb.x, .8 ) ) ), mo ) );
		m.get( 'wet' ).assign( max( m.get( 'wet' ), mo.mul( .55 ) ) );

		If( zs.lessThan( - .04 ).and( zs.greaterThan( - 9. ) ).and( fp.lessThan( .5 ) ).and( rb.z.lessThan( .6 ) ).and( rb.x.lessThan( .6 ) ), () => {

			const u = vec2( P.xy.add( uKs.xy.mul( zs ) ) ).toVar();
			const a = float( uD_s( u.div( 2.3 ).add( uTm.mul( vec2( .031, .019 ) ) ), 4. ).b ).toVar(), b = float( uD_s( u.yx.div( 1.8 ).sub( uTm.mul( vec2( .025, .034 ) ) ), 4. ).b ).toVar();
			const cu = float( pow( clamp( a.mul( .55 ).add( b.mul( .55 ) ), 0., 1. ), 2.2 ).mul( 2.3 ) ).toVar();
			m.get( 'a' ).mulAssign( mix( 1., add( .62, mul( .85, cu ) ), smoothstep( - .04, - .4, zs ).mul( smoothstep( - 9., - 3., zs ) ).mul( smoothstep( .5, .08, fp ) ).mul( clamp( uKs.z.mul( 3. ), 0., 1. ) ).mul( sunSh( P.add( vec3( 0., 0., 2. ) ) ) ) ) );

		} );

		m.get( 'snow' ).mulAssign( sub( 1., mo ) );
		const Dk = float( clamp( rb.y.mul( 165. ), 260., 1500. ) ).toVar();
		const da = float( smoothstep( Dk.mul( .80 ), Dk.mul( 1.02 ), vL ).mul( smoothstep( fp.mul( .7 ), fp.negate().mul( .7 ), rb.x ) ).mul( min( 1., rb.y.mul( 2. ).div( max( fp, .01 ) ) ) ) ).toVar();
		m.get( 'a' ).assign( mix( m.get( 'a' ), mix( vec3( .040, .062, .066 ), vec3( .60, .63, .65 ), smoothstep( .35, 1., rb.z ).mul( .75 ) ), da ) );
		m.get( 'snow' ).mulAssign( sub( 1., da ) );

	} );

	If( om.greaterThan( 0. ).and( gtM( P.xy ).greaterThan( 0. ) ), () => {

		const d = vec2( P.xy.sub( oGJ ) ).toVar();
		const k1 = vec4( mix( vec4( .5 ), uD_s( d.div( 1.7 ), 4. ), smoothstep( .05, .012, fp ) ) ).toVar(), k2 = vec4( mix( vec4( .5 ), uD_s( d.div( 6.3 ), 1. ), smoothstep( .25, .06, fp ) ) ).toVar();
		const n1 = float( vn( d.mul( .045 ).add( 3. ) ).mul( .6 ).add( vn( d.mul( .16 ) ).mul( .4 ) ) ).toVar();
		const sk = float( gtM( P.xy ).mul( smoothstep( .95, .35, length( d ).div( 165. ).add( mul( .75, n1.sub( .5 ) ) ) ) ) ).toVar();
		const bl_ = float( 0. ).toVar(), a = float( 0. ).toVar();
		a.assign( length( d.sub( vec2( 64., - 40. ) ) ).sub( 5. ) );
		bl_.assign( max( bl_, smoothstep( 11.5, 0., a ) ) );
		a.assign( length( d.sub( vec2( - 56., 40. ) ) ).sub( 17. ) );
		bl_.assign( max( bl_, smoothstep( 22.3, 0., a ) ) );
		a.assign( length( d.sub( vec2( - 36., - 58. ) ) ).sub( 9. ) );
		bl_.assign( max( bl_, smoothstep( 15.1, 0., a ) ) );
		a.assign( length( d.sub( vec2( 88., 42. ) ) ).sub( 12. ) );
		bl_.assign( max( bl_, smoothstep( 17.8, 0., a ) ) );
		a.assign( length( d.sub( vec2( 22., 82. ) ) ).sub( 7. ) );
		bl_.assign( max( bl_, smoothstep( 13.3, 0., a ) ) );
		a.assign( length( d.sub( vec2( - 104., - 18. ) ) ).sub( 6. ) );
		bl_.assign( max( bl_, smoothstep( 12.4, 0., a ) ) );
		bl_.assign( max( bl_, smoothstep( 30., 6., length( d ) ) ) );
		const c = vec3( mix( vec3( .420, .390, .340 ), vec3( .640, .612, .560 ), smoothstep( .30, .70, k2.a.mul( .5 ).add( n1.mul( .5 ) ) ) ) ).toVar();
		c.assign( mix( c, vec3( .735, .720, .680 ), bl_.mul( .75 ) ) );
		c.mulAssign( add( .74, mul( .46, k1.a ) ) );
		const zl = float( smoothstep( .52, .74, vn( vec2( atan( d.y, d.x ).mul( 9. ), length( d ).mul( .05 ) ) ).mul( .55 ).add( vn( d.mul( .30 ).add( 9. ) ).mul( .45 ) ) ).mul( sub( 1., bl_.mul( .4 ) ) ) ).toVar();
		c.assign( mix( c, c.mul( vec3( .92, .60, .36 ) ), zl.mul( .62 ) ) );
		const si = float( 0. ).toVar();
		a.assign( length( d.sub( vec2( - 14., 28. ) ) ).add( mul( 3., vn( d.mul( .7 ) ).sub( .5 ) ) ) );
		si.assign( max( si, smoothstep( 6.5, .8, a ) ) );
		a.assign( length( d.sub( vec2( 38., 14. ) ) ).add( mul( 3., vn( d.mul( .7 ) ).sub( .5 ) ) ) );
		si.assign( max( si, smoothstep( 6.5, .8, a ) ) );
		a.assign( length( d.sub( vec2( - 78., - 52. ) ) ).add( mul( 3., vn( d.mul( .7 ) ).sub( .5 ) ) ) );
		si.assign( max( si, smoothstep( 6.5, .8, a ) ) );
		a.assign( length( d.sub( vec2( 56., 74. ) ) ).add( mul( 3., vn( d.mul( .7 ) ).sub( .5 ) ) ) );
		si.assign( max( si, smoothstep( 6.5, .8, a ) ) );
		a.assign( length( d.sub( vec2( 12., - 34. ) ) ).add( mul( 3., vn( d.mul( .7 ) ).sub( .5 ) ) ) );
		si.assign( max( si, smoothstep( 6.5, .8, a ) ) );
		c.assign( mix( c, vec3( .640, .560, .200 ).mul( add( .7, mul( .6, k1.a ) ) ), si.mul( .85 ) ) );
		sk.assign( max( sk, max( bl_, si ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), c, sk.mul( sub( 1., mul( .0, m.get( 'snow' ) ) ) ) ) );
		m.get( 'snow' ).mulAssign( sub( 1., mul( .95, sk ) ) );
		const mk = float( bl_.mul( smoothstep( .35, .62, vn( d.mul( .21 ).add( 5. ) ).mul( .6 ).add( mul( .4, bl_ ) ) ) ) ).toVar();
		m.get( 'a' ).mulAssign( sub( 1., mul( .24, mk ).mul( sk ) ) );
		m.get( 'wet' ).assign( max( m.get( 'wet' ), mk.mul( .85 ).mul( sk ) ) );
		m.get( 'n' ).assign( normalize( m.get( 'n' ).add( sk.mul( vec3( k1.rg.mul( 2. ).sub( 1. ).mul( .30 ).add( k2.rg.mul( 2. ).sub( 1. ).mul( .22 ) ), 0. ) ).mul( sub( 1., mul( .7, mk ) ) ) ) ) );

	} );

	If( zo.x.greaterThanEqual( 0. ).and( abs( zf.x ).greaterThan( .02 ).or( zf.y.greaterThan( .02 ) ) ), () => {

		const h = float( zf.y ).toVar();
		const k1 = vec4( mix( vec4( .5 ), uD_s( P.xy.div( 2.3 ), 0. ), smoothstep( .09, .02, fp ) ) ).toVar(), k2 = vec4( mix( vec4( .5 ), uD_s( P.xy.div( 9.7 ), 1. ), smoothstep( .4, .1, fp ) ) ).toVar();
		const ma = float( smoothstep( .06, .55, h.add( mul( .35, k2.b.sub( .5 ) ) ) ) ).toVar();

		If( zo.x.greaterThan( 1.5 ), () => {

			ma.assign( smoothstep( .45, .80, h.add( mul( 1.1, vn( P.xy.div( 6.3 ) ).sub( .5 ) ) ).add( mul( .6, vn( P.xy.div( 2.7 ) ).sub( .5 ) ) ) ) );

		} );

		const sr = float( smoothstep( .4, 3., zf.x.negate() ).mul( sub( 1., ma ) ) ).toVar();

		If( zo.x.lessThan( .5 ), () => {

			const st = float( smoothstep( .02, .35, h.add( mul( .10, k1.b.sub( .5 ) ) ) ) ).toVar();
			const c = vec3( mix( vec3( .300, .280, .262 ), vec3( .455, .430, .402 ), k2.a.mul( .6 ).add( k1.a.mul( .4 ) ) ) ).toVar();
			m.get( 'a' ).assign( mix( m.get( 'a' ), c, st ) );
			m.get( 'snow' ).mulAssign( sub( 1., st ) );
			m.get( 'wet' ).mulAssign( sub( 1., st ) );
			m.get( 'n' ).assign( normalize( m.get( 'n' ).add( st.mul( vec3( k1.rg.mul( 2. ).sub( 1. ).mul( .25 ), 0. ) ) ) ) );

		} ).ElseIf( zo.x.lessThan( 1.5 ), () => {

			m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .84, .865, .90 ).mul( add( .86, mul( .20, k1.a ) ) ), ma ) );
			m.get( 'snow' ).assign( max( m.get( 'snow' ), ma.mul( .95 ) ) );
			m.get( 'n' ).assign( normalize( m.get( 'n' ).add( ma.mul( vec3( k1.rg.mul( 2. ).sub( 1. ).mul( .55 ).add( k2.rg.mul( 2. ).sub( 1. ).mul( .30 ) ), 0. ) ) ) ) );
			const ko = float( smoothstep( .9, 2.2, length( zf.zw ).mul( 256. ).div( zbL_( 1. ) ).mul( 8. ) ).mul( smoothstep( .75, 1.1, zf.x.negate() ) ).mul( smoothstep( 1.35, 1.0, zf.x.negate() ) ) ).toVar();
			m.get( 'a' ).mulAssign( sub( 1., mul( .22, ko ) ) );

		} ).Else( () => {

			const sw = vec3( m.get( 'a' ).mul( 1.28 ).add( vec3( .035, .028, .020 ) ) ).toVar();

			If( zo.x.greaterThan( 2.5 ), () => {

				sw.assign( mix( vec3( .120, .085, .058 ), vec3( .225, .165, .112 ), k1.a ) );

			} );

			const c = vec3( mix( sw.mul( .72 ), sw.mul( 1.12 ), k1.b.mul( .55 ).add( k2.a.mul( .45 ) ) ) ).toVar();
			const pa = float( smoothstep( .55, .80, vn( P.xy.div( 6.1 ) ).mul( .6 ).add( k2.b.mul( .4 ) ) ) ).toVar();
			c.assign( mix( c, c.mul( .62 ), pa.mul( .5 ) ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), c, max( ma, sr ) ) );
			m.get( 'snow' ).mulAssign( sub( 1., max( ma, sr ) ) );
			m.get( 'wet' ).assign( mix( m.get( 'wet' ), select( zo.x.greaterThan( 2.5 ), .35, 0. ), max( ma, sr ) ) );
			m.get( 'n' ).assign( normalize( m.get( 'n' ).add( max( ma, sr ).mul( vec3( k1.rg.mul( 2. ).sub( 1. ).mul( .75 ).add( k2.rg.mul( 2. ).sub( 1. ).mul( .4 ) ), 0. ) ) ) ) );

		} );

	} );

	If( rz.x.lessThan( 14. ), () => {

		const dp = float( rz.z.negate() ).toVar();
		const t1 = vec4( mix( vec4( .5 ), uD_s( vec2( dot( P.xy, vec2( .44, .90 ) ), P.z ).div( 5. ), 0. ), sub( 1., smoothstep( .06, .4, fp ) ) ) ).toVar();
		const lip = float( smoothstep( 14., 1., rz.x ) ).toVar();
		const gc = vec3( mix( vec3( .500, .350, .225 ), vec3( .580, .430, .290 ), vn( P.xy.div( 9. ) ) ).mul( add( .80, mul( .40, t1.b ) ) ) ).toVar();
		m.get( 'a' ).assign( mix( m.get( 'a' ), gc, lip.mul( .55 ).mul( smoothstep( .5, 2.5, rz.y ) ) ) );
		const wa = float( smoothstep( .7, 1.6, gU ) ).toVar();
		const b = float( fract( dp.div( 2.7 ).add( mul( .5, t1.b ) ).add( mul( .7, vn( P.xy.mul( .09 ) ) ) ) ) ).toVar();
		const wc = vec3( mix( vec3( .400, .255, .155 ), vec3( .300, .180, .110 ), smoothstep( .35, .6, b ).mul( smoothstep( 1., .85, b ) ) ) ).toVar();
		wc.assign( mix( wc, vec3( .210, .150, .110 ), smoothstep( 6., 22., dp ) ) );
		wc.mulAssign( add( .62, mul( .76, t1.b ) ).mul( mix( .06, 1., exp( max( dp.sub( 4. ), 0. ).negate().mul( .13 ) ) ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), wc, wa ) );
		m.get( 'n' ).assign( normalize( m.get( 'n' ).add( wa.mul( vec3( t1.rg.mul( 2. ).sub( 1. ).mul( .5 ), t1.g.mul( 2. ).sub( 1. ).mul( .4 ) ) ) ) ) );
		m.get( 'snow' ).mulAssign( smoothstep( 3., .4, dp ) );
		m.get( 'wet' ).mulAssign( sub( 1., mul( .6, wa ) ) );
		const da = float( sub( 1., ud ).mul( smoothstep( fp.mul( .6 ), fp.negate().mul( .6 ), rz.x.sub( .4 ) ) ).mul( min( 1., rz.y.mul( 2.4 ).div( max( fp, .01 ) ) ) ) ).toVar();
		m.get( 'a' ).mulAssign( sub( 1., mul( .93, da ) ) );

	} );

	If( sp.greaterThan( 0. ), () => {

		const nr = float( smoothstep( .030, .012, fp ) ).toVar();
		const cr = float( smoothstep( - .012, - .07, spD ) ).toVar();
		const pc = vec3( mix( vec3( .500, .405, .300 ), vec3( .610, .520, .405 ), spI ).mul( add( .86, mul( .28, vn( P.xy.mul( 1.9 ) ) ) ) ).mul( add( .90, mul( .2, uD_s( spP.div( .9 ), 1. ).a ) ) ) ).toVar();
		pc.assign( mix( pc, vec3( .40, .30, .21 ), mul( .5, smoothstep( .45, .70, fb( P.xy.div( 38. ) ) ) ) ) );
		const mid = float( sub( 1., nr ).mul( smoothstep( .22, .03, fp ) ) ).toVar();

		If( mid.greaterThan( 0. ), () => {

			const a = vec3( spV( P.xy.add( mul( .11, vec2( vn( P.xy.mul( 2.1 ) ), vn( P.xy.mul( 2.1 ).add( 7. ) ) ).sub( .5 ) ) ).div( .56 ) ) ).toVar();
			const w = float( .035 ).toVar();
			pc.mulAssign( sub( 1., mul( .80, mid ).mul( sub( 1., smoothstep( w.mul( .5 ), w.add( fp.mul( .9 ) ), a.x.mul( .56 ) ) ) ).mul( min( 1., w.mul( 1.6 ).div( fp ) ) ) ) );

		} );

		pc.mulAssign( mix( 1., .84, sub( 1., nr ).mul( sub( 1., mid ) ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), mix( pc, pc.mul( .40 ), cr ), sp.mul( sub( 1., m.get( 'snow' ) ) ) ) );
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), spN, sp.mul( sub( 1., mul( .8, m.get( 'snow' ) ) ) ) ) ) );
		const mo = float( uMk.mul( sub( 1., m.get( 'snow' ) ) ).mul( sp ) ).toVar();
		m.get( 'a' ).mulAssign( sub( 1., mul( .40, mo ) ) );
		m.get( 'wet' ).assign( max( m.get( 'wet' ).mul( sub( 1., sp ) ), mul( .35, mo ) ) );

	} );

	If( us.greaterThan( 0. ), () => {

		const fu = vec2( uq.w, P.z ).toVar();
		const t0 = vec4( mix( vec4( .5 ), uD_s( fu.div( 3.3 ), 0. ), sub( 1., smoothstep( .04, .2, fp ) ) ) ).toVar(), t1 = vec4( mix( vec4( .5 ), uD_s( fu.div( 14. ), 0. ), sub( 1., smoothstep( .2, .9, fp ) ) ) ).toVar(), g0 = vec4( mix( vec4( .5 ), uD_s( P.xy.div( 2.9 ), 1. ), sub( 1., smoothstep( .04, .2, fp ) ) ) ).toVar(), g1 = vec4( mix( vec4( .5 ), uD_s( P.xy.div( 11. ), 1. ), sub( 1., smoothstep( .15, .7, fp ) ) ) ).toVar();
		const fa = float( us.mul( smoothstep( .998, .965, sU ) ).mul( smoothstep( .85, 1.5, gU ) ).mul( smoothstep( .0, .6, uq.y.sub( 2. ) ) ) ).toVar();
		const dp = float( ub.x.sub( P.z ).add( mul( .9, vn( vec2( uq.w.mul( .03 ), uq.z ) ).sub( .5 ) ) ).add( mul( .5, t1.b.sub( .5 ) ) ) ).toVar();
		const x = float( dp.div( 2.4 ).add( mul( .8, vn( vec2( dp.mul( .21 ), uq.z ) ) ) ) ).toVar(), i = float( floor( x ) ).toVar(), f = float( x.sub( i ) ).toVar();
		const c0 = float( h2( vec2( i, uq.z.add( 5. ) ) ) ).toVar(), c1 = float( h2( vec2( i.add( 1. ), uq.z.add( 5. ) ) ) ).toVar();
		const w = float( smoothstep( .80, .98, f ) ).toVar();
		const cc = float( mix( c0, c1, w ) ).toVar();
		const b = vec3( mix( vec3( .335, .240, .165 ), vec3( .485, .375, .255 ), smoothstep( .15, .45, cc ) ) ).toVar();
		b.assign( mix( b, vec3( .40, .235, .145 ), smoothstep( .50, .60, cc ).mul( smoothstep( .78, .70, cc ) ) ) );
		b.assign( mix( b, vec3( .565, .485, .370 ), smoothstep( .82, .92, cc ) ) );
		const zw = float( h2( vec2( i.add( floor( w.add( .5 ) ) ), uq.z.add( 9. ) ) ) ).toVar();
		b.mulAssign( mix( 1., add( .55, mul( .9, g0.a ) ), step( .62, zw ) ) );
		b.assign( mix( b, vec3( .215, .160, .112 ), smoothstep( 1.3, .5, dp ) ) );
		b.mulAssign( add( .62, mul( .76, mul( .55, t0.b ).add( mul( .45, t1.b ) ) ) ).mul( add( .86, mul( .28, vn( vec2( uq.w.mul( .35 ), P.z.mul( .05 ) ) ) ) ) ) );
		const ta = float( us.mul( sub( 1., smoothstep( .85, 1.5, gU ) ) ).mul( smoothstep( .015, .09, sU ) ).mul( smoothstep( .75, .55, sU ) ).mul( smoothstep( 1., 4., uq.y ) ) ).toVar();
		const tc = vec3( mix( vec3( .36, .275, .190 ), vec3( .455, .365, .260 ), g1.b ).mul( add( .62, mul( .76, g0.a ) ) ) ).toVar();
		const mo = float( sub( 1., mul( .44, uMk ).mul( sub( 1., m.get( 'snow' ) ) ) ) ).toVar();
		m.get( 'a' ).assign( mix( m.get( 'a' ), tc.mul( mo ), ta.mul( .85 ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), b.mul( mo ), fa ) );
		m.get( 'snow' ).mulAssign( sub( 1., fa.mul( .9 ) ) );
		m.get( 'wet' ).assign( mix( m.get( 'wet' ), mul( .30, uMk ), fa ) );
		const al = vec3( usV( uq.z ).y, usV( uq.z ).x.negate(), 0. ).toVar();
		const g = vec2( t0.rg.mul( 2. ).sub( 1. ).mul( .55 ).add( t1.rg.mul( 2. ).sub( 1. ).mul( .45 ) ) ).toVar();
		m.get( 'n' ).assign( normalize( m.get( 'n' ).add( fa.mul( al.mul( g.x ).add( vec3( 0., 0., g.y ) ) ).mul( .8 ) ).add( ta.mul( vec3( g0.rg.mul( 2. ).sub( 1. ).mul( .55 ).add( g1.rg.mul( 2. ).sub( 1. ).mul( .3 ) ), 0. ) ) ) ) );

	} );

	If( us.greaterThan( 0. ).and( abs( uq.z.sub( 41. ) ).lessThan( .5 ) ).and( uq.x.lessThan( - 8. ) ), () => {

		const sk = float( skl( P.xy, uq ) ).toVar();

		If( sk.greaterThan( .05 ), () => {

			const ro = float( smoothstep( .05, .6, sk ) ).toVar();
			const n1_ = vec3( pow( abs( nrmOf( nm ) ), vec3( 3. ) ) ).toVar();
			n1_.divAssign( n1_.x.add( n1_.y ).add( n1_.z ) );
			const tX = vec4( uD_s( P.yz.div( 3.1 ), 0. ) ).toVar(), tY = vec4( uD_s( P.xz.div( 3.1 ), 0. ) ).toVar(), tZ_ = vec4( uD_s( P.xy.div( 3.1 ), 0. ) ).toVar();
			const t = vec4( tX.mul( n1_.x ).add( tY.mul( n1_.y ) ).add( tZ_.mul( n1_.z ) ) ).toVar();
			const rc = vec3( mix( vec3( .105, .092, .080 ), vec3( .300, .255, .205 ), t.b.mul( .7 ).add( mul( .3, t.a ) ) ).mul( add( .75, mul( .5, vn( vec2( P.z.mul( 1.3 ), P.x.mul( .2 ) ) ) ) ) ) ).toVar();
			const mo = float( smoothstep( add( 2.2, uMz.z ), .4, P.z.sub( uMz.x ).add( t.b.sub( .5 ) ) ) ).toVar();
			rc.mulAssign( mix( 1., .46, mo ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), rc, ro ) );
			m.get( 'wet' ).assign( max( m.get( 'wet' ), mo.mul( .6 ).mul( ro ) ) );
			const g = vec2( t.rg.mul( 2. ).sub( 1. ) ).toVar();
			m.get( 'n' ).assign( normalize( m.get( 'n' ).add( ro.mul( vec3( g.x.mul( n1_.y ).add( g.x.mul( n1_.z ) ), g.x.mul( n1_.x ).add( g.y.mul( n1_.z ) ), g.y.mul( n1_.x.add( n1_.y ) ) ) ).mul( .8 ) ) ) );

		} );

	} );

	const lv = vec4( lavaAt( P.xy ) ).toVar();
	const lc = float( smoothstep( .25, .7, lv.x.add( mul( .25, uD_s( P.xy.div( 31. ), 0. ).b.sub( .5 ) ) ) ) ).toVar();
	const em = vec3( 0. ).toVar();
	const R = float( length( P.xy.sub( VO ) ) ).toVar();

	If( lc.greaterThan( 0. ), () => {

		const dr = vec2( lavaDir( P.xy ) ).toVar();
		const sp = float( mix( 1.6, 3.2, lv.y ) ).toVar();
		const t = float( uTm.mul( .05 ) ).toVar();
		const k0 = float( fract( t ) ).toVar(), k1 = float( fract( t.add( .5 ) ) ).toVar();
		const q0 = vec2( P.xy.sub( dr.mul( sp ).mul( 20. ).mul( k0 ) ) ).toVar(), q1 = vec2( P.xy.sub( dr.mul( sp ).mul( 20. ).mul( k1 ) ).add( 17. ) ).toVar();
		const w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
		const c0 = vec3( uD_s( q0.div( 52. ), 2. ).rgb.mul( 1. ) ).toVar(), c1 = vec3( uD_s( q1.div( 52. ), 2. ).rgb ).toVar(), e0 = vec3( uD_s( q0.div( 11. ), 2. ).rgb ).toVar(), e1 = vec3( uD_s( q1.div( 11. ), 2. ).rgb ).toVar();
		const c = vec3( mix( c0, c1, w ) ).toVar(), e = vec3( mix( e0, e1, w ) ).toVar();
		const cr = float( c.b.mul( .45 ).add( e.b.mul( .25 ) ).add( mul( .30, mix( uD_s( q0.div( 170. ), 2. ).b, uD_s( q1.div( 170. ), 2. ).b, w ) ) ) ).toVar();
		const ed = float( smoothstep( .35, 1., lv.x ) ).toVar();
		const hot = float( lv.z.mul( mix( .72, 1.12, lv.y ) ).mul( mix( .55, 1., ed ) ) ).toVar();
		const crust = float( smoothstep( .42, .80, cr.sub( mul( .05, uMk ) ).add( hot.sub( .80 ).mul( .70 ) ).add( mul( .10, lv.y.sub( .5 ) ) ) ) ).toVar();
		const T = float( mix( .20, 1.0, crust ).mul( hot ) ).toVar();
		T.assign( mix( T, hot.mul( .62 ), smoothstep( 2., 26., fp ).mul( .55 ) ) );
		const Lm = vec3( bb( T ).mul( 1.15 ) ).toVar();
		em.assign( Lm.mul( lc ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .028, .026, .026 ), lc ) );
		const sl = vec2( mix( uD_s( q0.div( 52. ), 2. ).rg, uD_s( q1.div( 52. ), 2. ).rg, w ).mul( 2. ).sub( 1. ).mul( .8 ) ).toVar();
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), normalize( vec3( m.get( 'n' ).xy.add( sl.mul( .6 ) ), m.get( 'n' ).z ) ), lc ) ) );
		m.get( 'snow' ).mulAssign( sub( 1., lc ) );

	} );

	If( true, () => {

		const s = float( uLn_l( P.xy.sub( LO ).div( LS ).add( .5 ), 3. ).r ).toVar();
		m.get( 'a' ).mulAssign( mix( 1., .55, clamp( s.mul( 4. ), 0., 1. ) ) );

	} );

	If( R.lessThan( 200. ), () => {

		const t = float( uTm.mul( .03 ) ).toVar(), k0 = float( fract( t ) ).toVar(), w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
		const u = vec2( P.xy.sub( VO ) ).toVar();
		const dr = vec2( normalize( u.add( vec2( 40., 9. ) ) ) ).toVar();
		const a = float( uD_s( u.sub( dr.mul( k0 ).mul( 34. ) ).div( 70. ), 2. ).b ).toVar(), b = float( uD_s( u.sub( dr.mul( fract( t.add( .5 ) ) ).mul( 34. ) ).add( 9. ).div( 70. ), 2. ).b ).toVar();
		const c = float( mix( a, b, w ) ).toVar();
		const in_ = float( smoothstep( 128., 108., R ) ).toVar();
		em.addAssign( bb( mix( .30, 1.1, smoothstep( .40, .72, c ) ) ).mul( 1.8 ).mul( in_ ).mul( uLk ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .03 ), in_ ) );

	} );

	If( lw.x.sub( lw.y ).lessThan( 1.5 ).and( P.z.lessThan( lw.z.add( 1.2 ) ) ), () => {

		const k = float( smoothstep( 1.2, - .6, lw.x.sub( lw.y ) ).mul( uLk ) ).toVar();
		em.addAssign( lwF( P.xy, lw, fp ).mul( k ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .022 ), k ) );
		m.get( 'snow' ).assign( 0. );

	} );

	If( gr.lessThan( 33. ), () => {

		const g4 = vec4( uD_s( P.xy.div( 5.3 ).add( uTm.mul( .004 ) ), 0. ) ).toVar();
		const h = float( smoothstep( .56, .80, vn( gd.mul( .23 ).add( 3. ) ).mul( .7 ).add( mul( .45, g4.b ) ) ).mul( smoothstep( 33., 24., gr ) ) ).toVar();
		em.addAssign( bb( add( .42, mul( .42, h ).mul( add( .7, mul( .5, vn( vec2( uTm.mul( 1.7 ), gd.x.mul( .3 ) ) ) ) ) ) ) ).mul( h ).mul( 1.2 ) );

	} );

	const ao = float( mix( mix( 1., uK_s( iu( zwi( P.xy ).xy ) ).r, min( 1., mul( 1.1, gorA( P.xy, P.z, 0. ) ) ) ), uK_s( iu( P.xy ) ).r, inn( P.xy ) ) ).toVar();

	If( rd.lessThan( - .4 ), () => {

		ao.mulAssign( mix( .015, 1., exp( rd.add( .4 ).mul( .17 ) ) ) );

	} );

	If( spD.lessThan( 0. ), () => {

		ao.mulAssign( mix( 1., mix( .10, 1., exp( spD.mul( 22. ) ) ), sp ) );

	} );

	If( gr.lessThan( 36. ), () => {

		ao.mulAssign( mix( 1., .42, smoothstep( 0., 24., sub( 791.46, P.z ) ) ) );

	} );

	If( lw.x.sub( lw.y ).lessThan( 8. ), () => {

		ao.mulAssign( mix( 1., .6, smoothstep( 8., 1., lw.x.sub( lw.y ) ) ) );

	} );

	const sh = float( sunSh( P.add( vec3( nrmOf( nm ).xy.mul( 6. ), add( 2., vL.mul( .0035 ) ) ) ) ).mul( zbS( P ) ) ).toVar();

	If( zo.x.greaterThanEqual( 0. ).and( zo.x.lessThan( .5 ) ).and( zf.y.greaterThan( .4 ) ).and( uRc.z.greaterThan( .01 ) ), () => {

		const kz = vec4( uD_s( P.xy.div( 7.1 ), 2. ) ).toVar();
		em.addAssign( bb( uRc.z.mul( .62 ).mul( smoothstep( .45, .85, kz.b ) ).mul( smoothstep( .4, 2.5, zf.y ) ) ).mul( .8 ) );

	} );

	const E = vec3( sunT( P.z ) ).toVar();

	If( om.greaterThan( 0. ), () => {

		sh.mulAssign( osS( P ) );

	} );

	If( rd.lessThan( - .8 ), () => {

		const V = vec2( - 0.898794, 0.438371 ).toVar();
		const k = float( dot( uKs.xy, V ) ).toVar();
		const dr = float( max( rz.y.add( 1.2 ).sub( rz.w.mul( sign( k ) ) ), .2 ).div( max( abs( k ), .05 ) ) ).toVar();
		sh.mulAssign( smoothstep( - 1.2, .6, dr.mul( uKs.z ).add( rd ).add( .9 ) ) );
		sh.mulAssign( mix( smoothstep( - 15., - 8., rd ), 1., smoothstep( .75, .95, uKs.z ) ) );

	} );

	If( spD.lessThan( - .004 ).and( uKs.z.greaterThan( .02 ) ), () => {

		const s_ = vec2( uKs.xy.div( max( uKs.z, .12 ) ).mul( .035 ) ).toVar();
		const o = float( 0. ).toVar();

		Loop( { start: 1, end: 5 }, ( { i } ) => {

			const t = float( i ).toVar();
			o.assign( max( o, spH( spP.add( s_.mul( t ) ) ).sub( spD.add( mul( .035, t ) ) ) ) );

		} );

		sh.mulAssign( sub( 1., sp.mul( smoothstep( .0, .018, o ) ) ) );

	} );

	const nl = float( max( dot( m.get( 'n' ), uKs ), 0. ) ).toVar();
	const zt_ = float( smoothstep( .8, - 1.8, tZ( P.z ) ) ).toVar(), gl = float( 0. ).toVar();

	If( zt_.greaterThan( 0. ).and( uZi.y.greaterThan( .01 ).or( uZi.z.greaterThan( .01 ) ) ).and( lw.x.sub( lw.y ).greaterThan( 30. ) ).and( gr.greaterThan( 60. ) ), () => {

		const n0 = vec3( nrmOf( nm ) ).toVar();
		const hot = float( smoothstep( 2.2, 4.5, vq( P.xy ) ).mul( sub( 1., lc ) ) ).toVar();
		const sl_ = float( length( n0.xy ).div( n0.z ) ).toVar();
		const su = float( smoothstep( .10, .55, max( dot( m.get( 'n' ), uSun ), 0. ).mul( sh ) ).mul( smoothstep( .04, .30, uSun.z ) ) ).toVar();
		const q = vec4( uD_s( P.xy.div( 1.7 ), 1. ) ).toVar(), q2 = vec4( uD_s( P.xy.div( 23. ), 0. ) ).toVar();
		const fr = float( uZi.y.mul( zt_ ).mul( hot ).mul( sub( 1., mul( .92, su ) ) ).mul( add( .35, mul( .65, n0.z ) ) ).mul( smoothstep( .16, .62, mul( .45, q.b ).add( mul( .35, q2.b ) ).add( mul( .32, uZi.y ) ) ) ).mul( sub( 1., m.get( 'snow' ) ) ).mul( sub( 1., mul( .8, wt ) ) ) ).toVar();
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .70, .755, .81 ), fr.mul( .80 ) ) );
		gl.assign( uZi.z.mul( zt_ ).mul( hot ).mul( smoothstep( .30, .75, sl_ ) ).mul( smoothstep( .35, .60, q2.b.mul( .6 ).add( mul( .4, vn( P.xy.mul( .07 ) ) ) ).add( mul( .25, uZi.z ) ).sub( .05 ) ) ).mul( sub( 1., m.get( 'snow' ) ) ).mul( sub( 1., fr.mul( .6 ) ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), m.get( 'a' ).mul( .72 ).add( vec3( .045, .066, .082 ) ), gl.mul( .7 ) ) );
		m.get( 'wet' ).assign( max( m.get( 'wet' ), gl ) );
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), n0, gl.mul( .35 ) ) ) );
		nl.assign( max( dot( m.get( 'n' ), uKs ), 0. ) );

	} );

	const Es = vec3( E.mul( nl ).mul( sh ) ).toVar();
	const Ek = vec3( irr( P.z ).mul( ao ).mul( add( .62, mul( .38, m.get( 'n' ).z ) ) ).mul( mix( .55, 1., plumeSh( P ) ) ) ).toVar();
	const bn = vec3( E.mul( max( uKs.z, 0. ) ).mul( .5 ).add( irr( P.z ) ).mul( .22 ).mul( sub( 1., ao.mul( .6 ) ) ).mul( mix( vec3( .8, .62, .45 ), vec3( .5 ), smoothstep( 0., - 6000., P.x ) ) ) ).toVar();
	Ek.addAssign( vec3( .017, .024, .036 ).mul( add( .45, mul( .75, max( dot( m.get( 'n' ), vec3( - .35, - .45, .82 ) ), 0. ) ) ) ).mul( ao ).add( lavaGlow( P.xy, P.z ).mul( add( .35, mul( .65, ao ) ) ) ) );

	If( om.greaterThan( 0. ), () => {

		Ek.addAssign( osG( P ).mul( 3.14159 ) );

	} );

	If( uBo.w.greaterThan( 0. ), () => {

		const bl = vec3( uBo.xyz.sub( P ) ).toVar();
		const b2 = float( dot( bl, bl ) ).toVar();
		Ek.addAssign( vec3( .55, .65, 1. ).mul( uBo.w ).mul( 3.2e6 ).div( b2.add( 1.6e6 ) ).mul( add( .4, mul( .6, max( dot( m.get( 'n' ), normalize( bl ) ), 0. ) ) ) ) );

	} );

	const c = vec3( m.get( 'a' ).div( PI ).mul( Es.add( Ek ).add( bn ) ) ).toVar();

	If( gl.greaterThan( .01 ), () => {

		const Fg = float( add( .03, mul( .97, pow( sub( 1., clamp( dot( v, m.get( 'n' ) ), 0., 1. ) ), 4. ) ) ) ).toVar();
		c.assign( mix( c, irr( P.z ).mul( .38 ).add( vec3( .003, .004, .006 ) ), Fg.mul( gl ).mul( .8 ) ) );
		const h = vec3( normalize( v.add( uKs ) ) ).toVar();
		c.addAssign( E.mul( sh ).mul( nl ).mul( pow( max( dot( m.get( 'n' ), h ), 0. ), 240. ) ).mul( .8 ).mul( gl ) );

	} );

	If( bF.greaterThan( .01 ), () => {

		const Fb = float( add( .02, mul( .98, pow( sub( 1., clamp( dot( v, m.get( 'n' ) ), 0., 1. ) ), 5. ) ) ) ).toVar();
		c.assign( mix( c, irr( P.z ).mul( .35 ).add( vec3( .003, .004, .006 ) ), Fb.mul( bF ).mul( .9 ) ) );

	} );

	If( uMk.greaterThan( .01 ).or( uKl.greaterThan( .01 ) ), () => {

		const nk = vec3( m.get( 'n' ) ).toVar();
		const kj = float( 1. ).toVar();

		If( pd.greaterThan( .05 ).and( uOp.x.greaterThan( .02 ) ).and( uZi.x.greaterThan( 0. ) ), () => {

			const g = vec2( uD_l( P.xy.div( 2.4 ), 7., 0. ).rg.mul( 2. ).sub( 1. ).mul( .95 ).mul( pd ).mul( sub( 1., smoothstep( .007, .022, fp ) ) ) ).toVar();
			nk.assign( normalize( vec3( m.get( 'n' ).xy.sub( g ), m.get( 'n' ).z ) ) );
			kj.assign( clamp( add( 1., mul( 3.2, reflect( v.negate(), m.get( 'n' ) ).z.sub( reflect( v.negate(), nk ).z ) ) ), .35, 1.9 ) );

		} );

		const Fw = float( add( .02, mul( .98, pow( sub( 1., clamp( dot( v, nk ), 0., 1. ) ), 5. ) ) ) ).toVar();
		c.assign( mix( c, irr( P.z ).mul( .33 ).add( vec3( .003, .004, .006 ) ).mul( kj ), Fw.mul( max( pd, mul( .10, wm ).mul( sub( 1., m.get( 'snow' ) ) ) ) ) ) );

	} );

	If( true, () => {

		const h = vec3( normalize( v.add( uKs ) ) ).toVar();
		const s = float( pow( max( dot( m.get( 'n' ), h ), 0. ), mix( 18., 90., max( wt, m.get( 'wet' ) ) ) ).mul( mix( .012, .20, max( max( wt, m.get( 'wet' ) ), m.get( 'snow' ).mul( .35 ) ) ) ) ).toVar();
		c.addAssign( E.mul( sh ).mul( nl ).mul( s ).mul( .35 ) );

	} );

	If( m.get( 'snow' ).greaterThan( .01 ), () => {

		c.addAssign( m.get( 'snow' ).mul( E ).mul( sh ).mul( pow( max( dot( v.negate(), uKs ), 0. ), 4. ) ).mul( .02 ) );

	} );

	const ro_ = float( sub( 1., inn( P.xy ) ) ).toVar();

	If( ro_.greaterThan( 0. ), () => {

		ro_.mulAssign( rzO( P.xy ) );

	} );

	If( ro_.greaterThan( .01 ), () => {

		const Fr = float( add( .02, mul( .98, pow( sub( 1., clamp( v.z, 0., 1. ) ), 5. ) ) ) ).toVar();
		const hr = vec3( normalize( v.add( uKs ) ) ).toVar();
		c.assign( mix( c, irr( P.z ).mul( vec3( .40, .46, .54 ) ), Fr.mul( ro_ ) ).add( E.mul( sh ).mul( pow( max( hr.z, 0. ), 420. ) ).mul( .5 ).mul( ro_ ).mul( max( uKs.z, 0. ) ) ) );

	} );

	return vec4( c.add( em ), 1. );

}, { vP: 'vec3', vL: 'float', vZ: 'vec3', return: 'vec4' } );
